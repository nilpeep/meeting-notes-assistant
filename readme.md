meeting-notes-assistant/
backend/
app/
api/
v1/
routes/
auth.py
users.py
sessions.py # (bir sonraki adım)
transcripts.py # (bir sonraki adım)
notes.py # (bir sonraki adım)
audio.py # (bir sonraki adım)
core/
config.py
security.py
db/
base.py
session.py
models/
user.py
session.py # (bir sonraki adım)
transcript.py # (bir sonraki adım)
note.py # (bir sonraki adım)
audio.py # (bir sonraki adım)
schemas/
user.py
session.py # (bir sonraki adım)
transcript.py # (bir sonraki adım)
note.py # (bir sonraki adım)
audio.py # (bir sonraki adım)
services/
transcription_service.py # (OpenAI + diarization, sonra)
translation_service.py # (sonra)
storage_service.py # (ses dosyası storage, sonra)
main.py
**init**.py
frontend/ # Vite + React + TS projesi burada olacak
.gitignore
README.md

frontend/src/
api/
client.ts # axios instance
user/
authApi.ts
userApi.ts
session/
sessionsApi.ts
transcriptsApi.ts
notesApi.ts
audioApi.ts
auth/
AuthContext.tsx
ProtectedRoute.tsx
pages/
LoginPage.tsx
RegisterPage.tsx
SessionsPage.tsx
SessionDetailPage.tsx
theme/
ThemeProvider.tsx
router/
index.tsx
components/
layout/
AppShell.tsx
TopBar.tsx
Sidebar.tsx
ui/
Button.tsx
Input.tsx
Card.tsx
