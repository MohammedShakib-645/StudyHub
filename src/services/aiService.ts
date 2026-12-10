import type { AiProviderType } from '../types/studyhub';

export interface AiRequestOptions {
  provider: AiProviderType;
  apiKey: string;
  model: string;
  ollamaUrl: string;
  systemPrompt: string;
  userPrompt: string;
}

export interface AiResponseResult {
  ok: boolean;
  text: string;
  providerLabel: string;
  error?: string;
}

export async function callRealAiProvider(opts: AiRequestOptions): Promise<AiResponseResult> {
  const { provider, apiKey, model, ollamaUrl, systemPrompt, userPrompt } = opts;

  if (provider === 'gemini') {
    if (!apiKey.trim()) {
      return {
        ok: false,
        text: '',
        providerLabel: 'Gemini (Not Configured)',
        error: 'No Gemini API key configured. Add your key in Settings → AI Provider, or switch to Local Ollama.',
      };
    }
    try {
      const targetModel = model.trim() || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        targetModel
      )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || `Gemini HTTP ${res.status}`);
      }
      const data = await res.json();
      const text =
        data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || '';
      if (!text) throw new Error('Gemini returned an empty response.');
      return { ok: true, text, providerLabel: `Gemini (${targetModel})` };
    } catch (err) {
      return {
        ok: false,
        text: '',
        providerLabel: 'Gemini',
        error: err instanceof Error ? err.message : 'Gemini request failed.',
      };
    }
  }

  if (provider === 'openai') {
    if (!apiKey.trim()) {
      return {
        ok: false,
        text: '',
        providerLabel: 'OpenAI (Not Configured)',
        error: 'No OpenAI API key configured. Add your key in Settings → AI Provider.',
      };
    }
    try {
      const targetModel = model.trim() || 'gpt-4o-mini';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: targetModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || `OpenAI HTTP ${res.status}`);
      }
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content || '';
      if (!text) throw new Error('OpenAI returned an empty response.');
      return { ok: true, text, providerLabel: `OpenAI (${targetModel})` };
    } catch (err) {
      return {
        ok: false,
        text: '',
        providerLabel: 'OpenAI',
        error: err instanceof Error ? err.message : 'OpenAI request failed.',
      };
    }
  }

  // Local Ollama (100% free, local-first)
  try {
    const base = (ollamaUrl || 'http://localhost:11434').replace(/\/$/, '');
    const targetModel = model.trim() || 'llama3.2';
    const res = await fetch(`${base}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: targetModel,
        stream: false,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
    const data = await res.json();
    const text = data?.message?.content || '';
    if (!text) throw new Error('Ollama returned an empty response.');
    return { ok: true, text, providerLabel: `Local Ollama (${targetModel})` };
  } catch (err) {
    return {
      ok: false,
      text: '',
      providerLabel: 'Local Ollama',
      error:
        err instanceof Error
          ? `${err.message}. Ensure Ollama is running locally with CORS enabled, or configure Gemini/OpenAI in Settings.`
          : 'Ollama unavailable.',
    };
  }
}

export async function callRealAiVisionProvider(
  opts: AiRequestOptions & { imageDataUrl?: string }
): Promise<AiResponseResult> {
  const { provider, apiKey, model, systemPrompt, userPrompt, imageDataUrl } = opts;
  if (!imageDataUrl) return callRealAiProvider(opts);

  const match = imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return callRealAiProvider(opts);
  const mimeType = match[1];
  const base64Data = match[2];

  if (provider === 'gemini') {
    if (!apiKey.trim()) return callRealAiProvider(opts);
    try {
      const targetModel = model.trim() || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        targetModel
      )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [
            {
              role: 'user',
              parts: [
                { text: userPrompt },
                { inlineData: { mimeType, data: base64Data } },
              ],
            },
          ],
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || `Gemini HTTP ${res.status}`);
      }
      const data = await res.json();
      const text =
        data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || '';
      if (!text) throw new Error('Gemini returned an empty response.');
      return { ok: true, text, providerLabel: `Gemini Vision (${targetModel})` };
    } catch (err) {
      return {
        ok: false,
        text: '',
        providerLabel: 'Gemini Vision',
        error: err instanceof Error ? err.message : 'Gemini vision request failed.',
      };
    }
  }

  if (provider === 'openai') {
    if (!apiKey.trim()) return callRealAiProvider(opts);
    try {
      const targetModel = model.trim() || 'gpt-4o-mini';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: targetModel,
          messages: [
            { role: 'system', content: systemPrompt },
            {
              role: 'user',
              content: [
                { type: 'text', text: userPrompt },
                { type: 'image_url', image_url: { url: imageDataUrl } },
              ],
            },
          ],
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || `OpenAI HTTP ${res.status}`);
      }
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content || '';
      if (!text) throw new Error('OpenAI returned an empty response.');
      return { ok: true, text, providerLabel: `OpenAI Vision (${targetModel})` };
    } catch (err) {
      return {
        ok: false,
        text: '',
        providerLabel: 'OpenAI Vision',
        error: err instanceof Error ? err.message : 'OpenAI vision request failed.',
      };
    }
  }

  return callRealAiProvider(opts);
}
