# Doc Intel frontend

The React/TypeScript client for Doc-Intel-Backend. It supports existing general chat and the optional Document agent mode, with citations and expandable source excerpts. The API gateway retains authentication and scopes documents to the authenticated user; Python is not exposed directly to the browser.

## Run
Use Node 24. Set VITE_API_URL in .env to the backend origin (default http://localhost:5000), run npm ci then npm run dev. Configure the backend agent service separately. Select Document agent in Chat after uploading a document; the default General chat is unchanged.

## Verify
npm run build
npm test

The agent responds with grounded excerpts and chunk citations; page metadata is not yet implemented. Do not deploy until backend release gates and live integration tests pass.

Phase 2: Document agent is the default, showing page citations when available and an expandable activity trace. The backend runs without any local model daemon; optional external model use is administrator-configured and off by default.
