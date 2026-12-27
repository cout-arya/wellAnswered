# Set it up

[Back to the front page](../README.md)

How to run the app on your own computer, from the first start to the last key.

## Start the app

You need [Node.js](https://nodejs.org) 26, and Chrome or Edge.

1. Download the project and open a terminal inside its folder.
2. Run `npm install`
3. Run `npm run dev`
4. Open http://localhost:3000 and allow the microphone.

The trainer needs Azure. In the sound test, you can record all 30 words first.

## Start it with Docker instead

With [Docker Desktop](https://www.docker.com/products/docker-desktop/) open, one
command starts the app with its own Postgres database and the Python service:

```
docker compose up --build
```

Then open http://localhost:3000. If that port is taken, set `APP_PORT` first. Keys
come from `.env.local`, except the database address, so nothing you try there
touches your online database. `docker compose down` stops it, and
`docker compose down -v` also deletes that database.

## Connect Azure Speech

1. Sign in at https://portal.azure.com
2. Create a **Speech** resource and choose the **Free F0** pricing tier.
3. Open the resource, then **Keys and Endpoint**.
4. Copy `.env.example` to a new file named `.env.local`.
5. Paste **KEY 1** and the **Location/Region** (for example `centralindia`).
6. Stop the app with Ctrl+C, then run `npm run dev` again.
7. If you recorded sound test words earlier, open the sound test and press
   **Score saved recordings**.

Never share the key, paste it into a chat or upload `.env.local` to GitHub.
Git already ignores that file.

## Set up accounts

Accounts switch on when all four settings in `.env.local` are filled in. If a
setting is missing from your file, copy its line from `.env.example`.

**1. Database**

1. Create a free project at https://neon.com
2. Open **Connect** and copy the connection string.
3. Paste it after `DATABASE_URL=`
4. Run `npm run db:setup` to create the tables.

**2. Google sign-in**

1. Open https://console.cloud.google.com and create a project.
2. Open **Google Auth Platform** and fill in the app name and your email. Choose
   **External** users, then add your own email as a test user.
3. Open **Clients**, create a client and choose **Web application**.
4. Under **Authorised redirect URIs**, add
   `http://localhost:3000/api/auth/callback/google`
5. Copy the client ID and client secret into `GOOGLE_CLIENT_ID=` and
   `GOOGLE_CLIENT_SECRET=`

**3. The last two settings**

1. `BETTER_AUTH_SECRET=` needs long random text. This command makes one:
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
2. `OWNER_EMAILS=` is optional. Your own Google email here opens the **Usage** page
   and has no daily limit.

Anyone with a Google account can sign in.

Restart the app and open http://localhost:3000/sign-in. Progress already saved in
that browser is copied to your account the first time you open the trainer.

## Connect Gemini and Deepgram

Talking, the baseline test and resume questions need an account and these two free
keys in `.env.local`:

1. `GEMINI_API_KEY=` from https://aistudio.google.com/apikey
2. `DEEPGRAM_API_KEY=` from https://console.deepgram.com

After an update that changes the database, run `npm run db:setup` again.

## The Python service

Reports and lessons can be made by a second app, written in Python with FastAPI and
LangGraph. Its [README](../ai-service/README.md) shows how it works and how to start it.
Without it, the website makes them itself, with the same result.

## Free limits

- Each person can speak for 20 minutes and make 300 requests a day. The owner has no
  limit, and can change these numbers on the **Usage** page. The owner is
  anyone in `OWNER_EMAILS`.
- Azure voices: 500,000 characters a month, about 125 talks with the whole lesson
  played. This usually runs out first.
- Gemini: the best models answer about 20 requests a day each. After that the app
  uses lighter ones, so reports can be a little less careful.
- Azure: 5 hours of pronunciation checks a month. In interviews, only the first
  answer to each question is checked.
