import { LANGS } from './words.js'

export const NO_VOICE_TEXT = 'Нет голоса для этого языка или слова'

// Объекты речи держим до конца речи, иначе браузер может «потерять» их и замолчать.
const liveUtterances = []
let speakToken = 0

// Возвращает код языка для озвучки (например 'en-US') по коду языка карточки.
function speechLangTag(code) {
  const lang = LANGS.find((entry) => entry[0] === code)
  return lang ? lang[2] : ''
}

// Ищет голос для языка; без кода языка или без подходящего голоса возвращает null.
function findVoice(voices, code) {
  if (!code) return null
  return voices.find((voice) => String(voice.lang).toLowerCase().startsWith(code)) || null
}

// Создаёт объект речи для слова и держит на него ссылку до конца речи.
function createUtterance(word, langTag, voice, onStart, onUnavailable) {
  const utterance = new window.SpeechSynthesisUtterance(word)
  if (langTag) utterance.lang = langTag
  if (voice) utterance.voice = voice
  utterance.onstart = onStart
  const release = () => {
    const position = liveUtterances.indexOf(utterance)
    if (position >= 0) liveUtterances.splice(position, 1)
  }
  utterance.onend = release
  utterance.onerror = (errorEvent) => {
    release()
    const reason = errorEvent && errorEvent.error
    if (reason === 'language-unavailable' || reason === 'voice-unavailable') onUnavailable()
  }
  liveUtterances.push(utterance)
  return utterance
}

// Запускает речь через delay мс, если её не заменила более новая (token).
function startSpeech(synth, utterance, delay, token, onFail) {
  setTimeout(() => {
    if (token !== speakToken) return
    try {
      synth.resume()
      synth.speak(utterance)
    } catch {
      onFail()
    }
  }, delay)
}

// Произносит слово карточки; если голоса нет — вызывает onFail.
export function speak(card, onFail) {
  const synth = window.speechSynthesis
  if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') {
    onFail()
    return
  }
  try {
    const code = card.lang || ''
    const langTag = speechLangTag(code)
    const voices = synth.getVoices ? synth.getVoices() : []
    const voice = findVoice(voices, code)
    if (code && voices.length && !voice) {
      onFail()
      return
    }
    speakToken += 1
    const token = speakToken
    let started = false
    const attempt = (retryCount) => {
      const utterance = createUtterance(card.word, langTag, voice, () => { started = true }, onFail)
      const busy = synth.speaking || synth.pending
      if (busy || retryCount > 0) synth.cancel()
      // После cancel() Chrome нужна пауза, иначе следующая речь молча пропадает.
      const delay = busy || retryCount > 0 ? 150 : 0
      startSpeech(synth, utterance, delay, token, onFail)
      // Речь не началась — пробуем заново (до 2 повторов), потом сообщаем.
      setTimeout(() => {
        if (token !== speakToken || started) return
        if (retryCount < 2) attempt(retryCount + 1)
        else onFail()
      }, delay + 1000)
    }
    attempt(0)
  } catch {
    onFail()
  }
}
