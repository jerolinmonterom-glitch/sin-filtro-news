function stripHtmlToParagraphs(html) {
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<aside[\s\S]*?<\/aside>/gi, ' ');

  const authorMatch =
    cleaned.match(/(?:name=["']author["']|class=["'][^"']*author[^"']*["'])[^>]*>([^<]{2,80})</i) ||
    cleaned.match(/<meta[^>]+name=["']author["'][^>]+content=["']([^"']{2,80})["']/i);
  const author = authorMatch ? authorMatch[1].replace(/\s+/g, ' ').trim() : null;

  const paragraphs = [];
  const pRegex = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let match;
  while ((match = pRegex.exec(cleaned)) !== null) {
    const text = match[1]
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\s+/g, ' ')
      .trim();

    if (
      text.length >= 60 &&
      !/cookie|consent|privacy policy|subscribe|newsletter|accept all/i.test(text)
    ) {
      paragraphs.push(text);
    }
  }

  return {
    author,
    paragraphs: paragraphs.slice(0, 25)
  };
}

module.exports = async function handler(req, res) {
  const rawUrl = req.query && req.query.url ? String(req.query.url).trim() : '';
  if (!rawUrl) {
    return res.status(400).json({ ok: false, error: 'Parámetro url requerido.' });
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl);
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return res.status(400).json({ ok: false, error: 'Protocolo no permitido.' });
    }
  } catch (_) {
    return res.status(400).json({ ok: false, error: 'URL inválida.' });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml'
      }
    });
    clearTimeout(timeout);

    if (!response.ok) {
      return res.status(502).json({
        ok: false,
        error: `No se pudo leer la fuente (${response.status}).`
      });
    }

    const html = await response.text();
    const extracted = stripHtmlToParagraphs(html);

    res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=300');
    return res.status(200).json({
      ok: true,
      url: parsedUrl.toString(),
      author: extracted.author,
      paragraphs: extracted.paragraphs
    });
  } catch (err) {
    clearTimeout(timeout);
    return res.status(504).json({
      ok: false,
      error: 'No fue posible extraer el artículo completo desde el origen.'
    });
  }
};