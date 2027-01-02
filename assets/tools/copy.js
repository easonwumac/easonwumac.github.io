const manual = {
  'zh-Hant':'請長按或選取下方文字，再按「複製」。', en:'Press and hold or select the text below, then choose Copy.',
  'zh-Hans':'请长按或选中下方文字，再点“复制”。', ja:'下のテキストを長押しまたは選択して、コピーしてください。',
  ko:'아래 텍스트를 길게 누르거나 선택한 다음 복사하세요.', es:'Selecciona el texto de abajo y elige Copiar.',
  de:'Text unten markieren und „Kopieren“ wählen.', fr:'Sélectionnez le texte ci-dessous et choisissez Copier.'
};

export function copyButton(parent, getText, label, copied, scope=parent, hint='') {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  const fallback = document.createElement('textarea');
  fallback.readOnly = true;
  fallback.hidden = true;
  fallback.setAttribute('aria-label', label);
  const notice = document.createElement('small');
  notice.setAttribute('role','status');
  notice.hidden = true;
  parent.append(button, notice, fallback);
  let timer, turn=0;
  button.onclick = async () => {
    const n=++turn;
    const text = getText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (n !== turn) return;
      notice.textContent = hint;
      notice.hidden = !hint;
      fallback.hidden = true;
      fallback.value = '';
      button.textContent = copied;
      clearTimeout(timer);
      timer = setTimeout(() => {button.textContent = label; notice.hidden = true;}, 4400);
    } catch {
      if (n !== turn) return;
      clearTimeout(timer);
      notice.textContent = [manual[document.documentElement.lang] || manual.en,hint].join(' ');
      notice.hidden = false;
      button.textContent = label;
      fallback.value = text;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      fallback.scrollTop = 0;
      fallback.scrollLeft = 0;
    }
  };
  function clear() {
    turn++;
    clearTimeout(timer);
    fallback.hidden = true;
    fallback.value = '';
    notice.hidden = true;
    button.textContent = label;
  }
  scope.addEventListener('input', clear);
  scope.addEventListener('click', e => {
    if (e.target.closest('button') && e.target !== button) clear();
  });
  return button;
}

const shareLabels = {
  'zh-Hant': ['分享結果', '請傳整段文字，單獨的網址不含結果。', '無法開啟分享，請改用複製。'],
  en: ['Share result', 'Send the full text. The link alone won’t include the result.', 'Sharing is unavailable. Use Copy instead.'],
  'zh-Hans': ['分享结果', '请发送整段文字，单独的网址不含结果。', '无法打开分享，请改用复制。'],
  ja: ['結果を共有', '結果を送るには全文を共有してください。リンクだけでは結果は届きません。', '共有できません。コピーしてください。'],
  ko: ['결과 공유', '링크에는 결과가 없습니다. 전체 텍스트를 보내세요.', '공유할 수 없습니다. 복사를 이용하세요.'],
  es: ['Compartir resultado', 'Envía el texto completo. El enlace no incluye el resultado.', 'No se puede compartir. Usa Copiar.'],
  de: ['Ergebnis teilen', 'Sende den ganzen Text. Der Link enthält kein Ergebnis.', 'Teilen nicht möglich. Bitte kopiere den Text.'],
  fr: ['Partager le résultat', 'Envoyez le texte complet. Le lien seul ne contient pas le résultat.', 'Partage indisponible. Utilisez Copier.']
};

export function resultActions(parent, getText, label, copied, scope, options = {}) {
  const [defaultSend,defaultHint,failed] = shareLabels[document.documentElement.lang] || shareLabels.en;
  const {kind = 'result', send = defaultSend, hint = defaultHint} = options;
  const group = document.createElement('fieldset');
  group.className = 'result-actions';
  const note = document.createElement('legend');
  note.textContent = hint;
  group.append(note);
  const copy = copyButton(group, getText, label, copied, scope);
  copy.className = 'copy-' + kind;
  if (navigator.share) {
    const share = document.createElement('button');
    share.type = 'button';
    share.textContent = send;
    share.className = 'share-' + kind;
    copy.before(share);
    share.onclick = async () => {
      const text = getText();
      if (!text) return;
      share.disabled = true;
      try {
        await navigator.share({text});
      } catch (error) {
        if (error.name !== 'AbortError' && text === getText()) notice.textContent = failed;
      } finally { share.disabled = false; }
    };
    const notice = document.createElement('small');
    notice.setAttribute('role', 'status');
    group.append(notice);
    for (const event of ['input', 'click']) scope.addEventListener(event, () => notice.textContent = '', true);
  }
  parent.append(group);
  return group;
}
