# Supabase & OpenAI setup (notes sync + AI summaries)

This file explains how to configure Supabase and OpenAI for the project so notes can sync across devices and the AI summary feature works.

**Last Updated**: December 4, 2025

1. Create a Supabase project

- Go to https://app.supabase.com and create a new project.

2. Get client keys

- From the project dashboard > Settings > API, copy the "URL" and the "anon" key.

3. Add environment variables

- Copy `.env.example` to `.env` in the project root and fill in the values:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_OPENAI_KEY=sk-...
```

Restart the dev server after updating `.env`.

4. Create the notes table and RLS policies

- Open Supabase console > SQL editor and paste the contents of `supabase/notes_table.sql` then run it.

5. Test authentication

- In the Learn page, enter your email and request a magic link. Click the link from your email to sign in.

6. Test sync

- While logged in, create/save a note. That note will be saved locally and an attempt will be made to upsert it to Supabase.
- Log in from another browser/device (using the same account) and confirm the note appears after sync. If needed, reload the app.

7. OpenAI

- Add your OpenAI API key to `.env` as `VITE_OPENAI_KEY` if you want the app to call OpenAI directly from the client.
- For production, consider adding a server-side proxy to avoid exposing your key in client builds.

8. Notes on security and next steps

- Ensure RLS policy is enabled and tested: users should only see their own notes.
- If you want server-side OpenAI calls, I can add a tiny Node/Express proxy that calls OpenAI using a server key.
