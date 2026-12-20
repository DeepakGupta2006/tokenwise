# Retro

## 1. The hardest bug I hit, and how I found it

The hardest bug was the first real call to Gemini on Day 4. My intake code had passing tests (92 in the whole project at that point), but the real call came back with HTTP 400: "schema produces a constraint that has too many states for serving". My route showed only a generic 502, so I could not see why.

I suspected my API key first, then the model name, then the request size. None of those fit, because the same key worked in a simple test call. What helped was adding a technical reason to the response in development only, which printed Google's actual message. It said the response schema was too complex.

The cause was my own design. I had converted my strict Zod schema into the schema I sent to Gemini, with number limits, array limits and an enum of 16 model ids. Google's server refuses schemas with too many possible states. My tests had never caught it because my fake Gemini accepted any schema.

The fix was to send Gemini a simple schema (shapes and short lists only) and keep every strict rule in Zod, which checks the answer in my code anyway. I also added a note in PROMPTS.md. The lesson I took: a mock can only tell you what you already believe about the API. Anything that talks to an outside service needs one real call before I trust it.

## 2. A decision I reversed during the week

On Day 5 I reversed how I applied rate limits. I first used the same per-visitor limits in every environment: 10 saved reports an hour per address. That looked safe and simple.

Then I tried to connect Supabase on my own computer. My saves kept failing for a different reason (a wrong URL), and every failed attempt still counted. After a few tries the page told me "You have saved a lot of reports", a 429, and I could not test anything, including the fix. I was locked out of my own app by the protection I wrote.

I changed it so the per-address limits are loosened outside production only. The daily totals (500 reports, 80 emails, the intake spend cap) stay the same everywhere, so local testing can never spend real money or send real volume. Production keeps the strict limits. A test checks both modes.

An earlier reversal on Day 2 was similar in spirit: my first quality tiers were relative to each provider, and the engine recommended Mistral Small 4 as a "mid" replacement for a flagship model. I moved all models onto one shared scale. In both cases I changed my mind after seeing the behaviour with real data, not before.

## 3. How my intake prompt evolved

The input that broke an early version was: "I use Claude a bit for my side project, not sure how much."

The first prompt said to return a workload only when there was enough information. For this input it returned nothing, and the page said "Try naming the model". But I had named one, and the message sent the visitor in the wrong direction.

I fixed it in two parts. First, I added rule 14 to the prompt: if the text says the person uses an LLM or names a model but gives no volume, still return one workload, with requests and token counts empty and listed as inferred. An empty list is allowed only when there is no LLM use at all, and then the model must say why. Second, I changed the message to "Say which model you use, roughly how many requests a month and what it does."

Now the same input gives one draft with the Claude model filled in and the numbers marked "Guessed", so the visitor sees what is missing and fills it in. The code also demotes any number the model produced that does not appear in the visitor's text, so a guess can never look like a fact. The other five test inputs and what each one really returned are in PROMPTS.md.

## 4. How I used AI coding tools

I used Claude for most of the code, tests and documents in this project, working step by step: I described what the day needed, Claude wrote code and explanations, and I ran everything on my own computer (Windows, VS Code, PowerShell), pasted the errors and screenshots back, and decided what to keep. I created the accounts and keys (Gemini, Upstash, Supabase, Resend, Vercel) myself and kept all secrets out of the chat and out of git.

What I did not trust it with: real prices (every price comes from an official page and has a checked date), the quality tiers (they are my judgment, and I say so in MODEL_TIERS.md), my API keys, and the customer conversations, which have to come from real people.

One time it was wrong and I caught it: the intake code passed all its tests but the first real Gemini call failed with HTTP 400, because the fake Gemini in the tests did not check the schema (see question 1). I only found it because I ran the real thing and read the actual error. Another time, my first price tiers made the engine recommend a small model for a frontier-quality job. I noticed it when I read the recommendations the engine produced, because they did not make sense, and I changed the tiers to one shared scale.

## 5. Self-rating (1 to 10)

- **Discipline: 8.** Commits on five different days and a build-log entry every day, but Day 3 was only 3 hours, and the customer conversations started later than they should have.
- **Code quality: 8.** Typed, small pure functions, 140 tests, CI green, all limits in one file each. Some UI components are longer than I would like.
- **Design sense: 6.** The report page is clear and passes accessibility, but it is a clean dark layout, not a distinctive brand, and I did not test it on many devices.
- **Problem-solving: 8.** I found the Gemini schema limit and the Supabase URL problem by reading real errors, not by guessing.
- **Product thinking: 7.** The honest "already efficient" case, the privacy split between reports and leads and the share page are good; the quality tiers still rest on my judgment, not on benchmarks.
