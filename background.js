const defaultLang = "hi";
const languageOptions = [
  { id: "speak-lang-hi", title: "Hindi", code: "hi" },
  { id: "speak-lang-en", title: "English", code: "en" },
  { id: "speak-lang-es", title: "Spanish", code: "es" },
  { id: "speak-lang-fr", title: "French", code: "fr" },
  { id: "speak-lang-de", title: "German", code: "de" },
];

chrome.contextMenus.create({
  id: "speak-selection-root",
  title: "Translate & Speak",
  contexts: ["selection"],
});

languageOptions.forEach((lang) => {
  chrome.contextMenus.create({
    id: lang.id,
    parentId: "speak-selection-root",
    title: lang.title,
    contexts: ["selection"],
  });
});

async function translateText(text, targetLang) {
  if (!text || !targetLang) return text;
  if (targetLang === "en") {
    // preserve english text directly
    return text;
  }

  const encodedText = encodeURIComponent(text);
  const url = `https://api.mymemory.translated.net/get?q=${encodedText}&langpair=en|${targetLang}`;

  try {
    const response = await fetch(url);
    if (!response.ok)
      throw new Error("Translation API error " + response.status);
    const data = await response.json();

    const translated = data.responseData && data.responseData.translatedText;
    if (translated && translated.length > 0) {
      return translated;
    }

    // fallback to raw text
    return text;
  } catch (e) {
    console.error("Translate error:", e);
    return text;
  }
}

async function speakSelection(selectionText, selectedLang) {
  const langCode = selectedLang || defaultLang;
  const translation = await translateText(selectionText, langCode);

  chrome.tts.speak(translation, {
    rate: 0.7,
    lang: langCode,
    enqueue: false,
  });
}

chrome.contextMenus.onClicked.addListener(function (info, tab) {
  if (!info.selectionText) return;

  const item = languageOptions.find((lang) => lang.id === info.menuItemId);
  if (item) {
    speakSelection(info.selectionText, item.code);
    return;
  }

  if (info.menuItemId === "speak-selection-root") {
    // default language if root clicked
    speakSelection(info.selectionText, defaultLang);
  }
});
