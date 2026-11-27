# SIN FILTRO NEWS

Portal de noticias y entretenimiento con enfoque editorial oscuro, multiidioma (`ES`, `EN`, `FR`), caché local, lectura completa/WebView y narración por voz (TTS).

## Curaduría y autoría
* **Curaduría oficial:** Jerolin Montero — Estudiante de Ingeniería en Sistemas y Técnico en Soporte de Redes y Sistemas Informáticos.

## Estructura principal
* `server.js`: Servidor local Express y proxy de API.
* `api/`: Funciones serverless (`news.js`, `article-full.js`).
* `vercel.json`: Configuración de rutas y despliegue en Vercel.
* `public/`: Frontend (`index.html`, `css/styles.css`, `js/app.js`, `js/cacheManager.js`, `js/mockData.js`, `img/jerolin-perfil.jpg` y `assets/`).

## Ejecución local
1. Instala las dependencias con `npm install`.
2. Crea tu archivo `.env` a partir de `.env.example` y configura `NEWSDATA_API_KEY` si vas a usar la API externa.
3. Inicia el servidor con `node server.js` y abre `http://localhost:3000`.
