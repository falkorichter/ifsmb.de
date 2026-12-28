---
layout: page
title: Preparing for an engineering manager interview
lead: The questions engineering manager interviews usually ask, my stories for them, and the topics worth refreshing after some time away from management.
permalink: /challenges/wie-kann-man-an-vielen-schulen-wirken/interview-prep/
linked: [/challenges/wie-kann-man-an-vielen-schulen-wirken/, /challenges/wie-kann-man-an-vielen-schulen-wirken/feedback/, /challenges/wie-kann-man-an-vielen-schulen-wirken/certificates/, /challenges/wie-kann-man-an-vielen-schulen-wirken/reference-letter/, /projects/vorstand-beim-vow/, /projects/3d-druck-ag-ktg/, /team/falko-richter/]
uuid: 2bcde966-aede-46cc-97b8-8f828a95e2fa
---

It's been a while since I last worked as a manager, so this is my preparation sheet: how engineering manager (EM) interviews usually work, the questions that come up again and again, which of my own stories answers them, and the topics worth refreshing. The stories come from the [Dayjob section]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/' | relative_url }}#dayjob), [what my reviews say]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/feedback/' | relative_url }}) and my [🎓 certificates]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/certificates/' | relative_url }}). Places marked <span class="todo">like this</span> still need details only I know.

**Contents:** [🗓️ Wednesday: 75 minutes with the VP of Engineering](#vp) · [How the interviews work](#rounds) · [How to answer](#star) · [My story bank](#stories) · ["Tell me about a challenge where you had to step in"](#step-in) · [Question bank](#questions) · [Topics to refresh](#topics) · [Questions to ask them](#ask) · [Checklist for the day](#checklist) · [Reading list](#reading-list)

## Wednesday: 75 minutes with the VP of Engineering
{: #vp}

The next conversation is a 75-minute get-to-know with the VP of Engineering – my potential future boss. That's a different conversation than a panel interview: less "prove it", more "can I trust this person with a team, and do we work well together?". It goes both ways – I'm finding out the same about them.

**🎯 What a VP of Engineering wants to find out:**

- **Trust:** can I hand this person a team and sleep well?
- **No surprises:** will they keep me informed, raise risks early and solve problems at their level?
- **Judgement:** do they make good calls when things are unclear – and know when to escalate?
- **Fit:** does their way of leading fit mine and our culture? Will the team follow them?
- **Growth:** will they grow with the role, and help me with my goals?

<details class="collapsible" open markdown="1">
<summary>⏱️ How 75 minutes usually go</summary>

| Time | What happens | My focus |
|---|---|---|
| ~5 min | Small talk, introductions | Be relaxed, good audio and video (my strength) |
| ~10 min | "Tell me about yourself" – and they tell me about the role | The 90-second version, then **listen** and take notes |
| ~35 min | Their questions: leadership, situations, how I work with a boss | Two-minute stories, then stop and let them ask |
| ~20 min | My questions | Ask about *them* and the team – this is where I learn the most |
| ~5 min | Next steps | Ask how the process continues and when I'll hear back |

Seventy-five minutes is long: there's time for real follow-ups. Better three stories told well than ten told quickly.

</details>

<details class="collapsible" open markdown="1">
<summary>⭐ The three stories I want them to remember</summary>

1. **Passion and professionalism – the handover at Wayfair (story 4).** Everyone in Berlin was laid off, and I stayed until the end, so everything was handed over properly and nobody was left behind.
2. **Judgement with data – the noisy alert (story 1).** I looked at the impact before deciding and changed the process for the whole organisation, without a title.
3. **Firm and fair – the mini-job member (story 10).** I didn't look away, based it on facts, let the process decide and stayed steady under pressure.

Story 5 (the resignation threat on the board) is ready if they ask about conflict or pressure.

</details>

<details class="collapsible" markdown="1">
<summary>"Why do you want to be a manager again, after years as an individual contributor?"</summary>

> "At Wayfair I was an individual contributor, but I kept ending up in leadership work: monitoring as code across the organisation, on-call standards, 23 talks for another team, and finally the handover to India. My people leadership continued in volunteering – on two association boards and in the school clubs. What motivates me most is a team that succeeds and people who grow, not my own code. So now I want to lead in my day job again."

**💡 Why it works:** it turns the gap into a choice, with proof that the leadership never stopped.

</details>

<details class="collapsible" markdown="1">
<summary>"How do you want to be managed? What do you need from me?"</summary>

> "Clear goals and context – why something matters – and then trust to find the way. A regular 1:1 where I can bring problems early and get honest feedback, including the uncomfortable kind. And I'd like you to tell me how you want to be informed: I'd rather give you a heads-up too early than let you be surprised."

**❓ Be ready for:** *"How often do you want a 1:1 with me?"* → weekly or every two weeks at first, less once we know each other.

</details>

<details class="collapsible" markdown="1">
<summary>"How will you keep me informed? When do you escalate?"</summary>

No surprises: an early heads-up on risks, short written updates, decisions with the options I considered. I escalate when it affects customers, other teams, money or people's safety, or when I need a decision above my level – always with a proposal, not just the problem. From the board: facts first, in person where possible, then a written summary.

</details>

<details class="collapsible" markdown="1">
<summary>"Tell me about a time you disagreed with your boss."</summary>

**My principle:**

> "When I disagree with my manager, I first try to understand *why* we're doing it. If I can agree with the goal, I'll work with it – even if I'd have chosen a different way. If I still disagree, I use the system: an RFC or another shared document, where everyone can comment and the reasons are written down. A good written explanation often brings the real problem to the surface – sometimes on my side. And once a decision is made, I commit to it."

**My example: follow-the-sun on-call at Wayfair (story 11)**

| Step | What happened |
|---|---|
| **Situation** | On-call in payments spanned several time zones, and people were paged at night. My manager and I wanted a follow-the-sun model. My skip-level wasn't convinced and had a different picture of how on-call should work; another manager owned the decision. |
| **Task** | As an individual contributor, make the case together with my manager – without going around anyone. |
| **Action** | First tried to understand the concern <span class="todo">what it was: cost, fairness between locations, handover quality …</span> · wrote an RFC together with my manager · collected external sources, citations and best practices – [Increment's issue on on-call](https://increment.com/on-call/) was a big inspiration – plus our own incident data · put it up for open review. |
| **Result** | <span class="todo">adopted? fully or partly, how long it took, did the nights get quieter?</span> I later set up the follow-the-sun on-call schedule. |
| **Learning** | Disagreeing upwards works best in writing and in the open: the RFC turned a difference of opinion into a document everyone could improve. |

**🗣️ Ready to say (about two minutes):**

> "At Wayfair, on-call in payments spanned several time zones, and people were woken up at night. My manager and I wanted a follow-the-sun model, but my skip-level wasn't convinced – they had a different picture of how on-call should work. I was an individual contributor, and the decision belonged to another manager, so going around anyone wasn't an option. Instead, my manager and I wrote an RFC together. We collected external sources and best practices – Increment's issue on on-call was a big inspiration – and our own incident data, and put it up for open review. <span class="todo">how it ended</span> What I learned: when I disagree with someone above me, the best tool is a well-written document in the open. It either convinces people, or it shows me what I missed."

**💡 Why it works:** respectful, through the proper channels, together with my manager, backed by data and outside sources – and a learning that I'd apply with my future boss, too.

**❓ Be ready for:**

- *"What was their concern, and did you change the proposal because of it?"* <span class="todo">answer</span> – even a small change shows I listened, not just pushed.
- *"What if they had said no?"* → disagree and commit: support the decision, measure how it goes, and bring it up again with data if needed. <span class="todo">a real example where I committed to a decision I disagreed with</span>

**⚠️ Careful with the wording:** say "my skip-level wasn't convinced" or "had a different picture" – not "had no insight". I'm talking to my future boss: they listen for how I'd talk about *them*.

</details>

<details class="collapsible" markdown="1">
<summary>"What would your first 90 days look like?"</summary>

First 30 days: listen – 1:1s with everyone in the team, the stakeholders, the code, recent incidents and metrics; change nothing big. Days 30–60: one or two quick wins the team itself asks for. Days 60–90: share what I learned and a plan, agreed with the team and with you. And: document my own onboarding, so the next person has it easier.

</details>

<details class="collapsible" markdown="1">
<summary>"How technical will you be? Will you still write code?"</summary>

Close to the details, but not in the critical path: I read code and designs, ask the right questions and unblock people – I don't take the work away from the team. Small things like tooling, prototypes or monitoring, yes; the team's important features, no. And I keep building on my own: right now a Signal bot for our workshop that answers questions with a local LLM ([story 13](#bot)) – that's how I stay credible on AI.

</details>

<details class="collapsible" markdown="1">
<summary>"Where do you see yourself in two or three years?"</summary>

A team that runs well on its own, people who grew – some of them promoted – and me growing as a manager, maybe with more teams or a bigger scope. <span class="todo">my honest answer</span>

</details>

**🙋 Questions for the VP of Engineering** (pick four or five, they're on top of [the general ones](#ask)):

- What would make you say, after six months, "this was a great hire"?
- What's the biggest challenge for this team right now – and for your organisation?
- Why is the position open? What happened to the previous manager, or is the team new?
- How do you like to work with your managers: 1:1s, autonomy, how you want to be informed?
- How do you support your managers' growth? How are managers evaluated here?
- How are decisions made between engineering, product and the business?
- What do you enjoy most about your job – and what keeps you up at night?
- How would you describe the team's mood today?
- **How do you make room for learning – is it part of the culture?** You're still quite startup-like, where learning often loses against the next deadline. In my team I'd like to give everyone an afternoon every two weeks for self-study, blocked in the calendar, and in return ask for an internal blog post or a short knowledge-sharing session. Would that fit here? *(Listen for: is there already something like it, does leadership protect it, or is it "nice idea, but not now"?)*

**After the conversation:** write down every question and how it went, while it's fresh, and send a short thank-you.

## How EM interviews usually work
{: #rounds}

Most companies use several conversations, each looking at one side of the job. Not every company has all of them, and some combine them.

| Round | What they want to find out |
|---|---|
| Recruiter or HR screen | Motivation, salary expectations, notice period, location and remote work, the rough fit |
| Hiring manager | Why management, why this company, how I lead, how I'd fit into their team and its situation |
| People and leadership (behavioural) | Real stories: conflict, feedback, underperformance, growing people, hiring, building a team |
| Execution and delivery | Planning, prioritisation, missed deadlines, technical debt, incidents, working with product |
| Technical or system design | Enough depth to guide architecture decisions, judge risks and earn the engineers' trust – usually less coding, more design and trade-offs |
| Cross-functional (product manager, designer, peer EM) | How I work with other roles, handle disagreement, say no and keep promises |
| Values or "bar raiser" | Whether I raise the level of the organisation; often the same behavioural questions with more follow-ups |

The follow-up questions matter more than the first answer: "What would you do differently?", "What did *you* do?", "How did you measure that?", "What did the other person say?". Every story needs enough real detail to survive three follow-ups.

## How to answer: STAR, plus what I learned
{: #star}

Behavioural questions ("Tell me about a time when …") are best answered with **STAR**, plus an L at the end:

- **Situation** – one or two sentences of context: team, size, what was at stake.
- **Task** – what was my responsibility, and why did it land on me?
- **Action** – what *I* did, step by step. This is the longest part. Say "I", not "we", where it was me.
- **Result** – what changed, with a number if possible (incidents per week, time saved, people onboarded).
- **Learning** – what I'd do the same or differently next time. Interviewers love honest reflection.

Aim for about two minutes, then stop and let them ask. A story where something went wrong and I learned from it is often stronger than a pure success story. Never blame former colleagues or employers; describe the situation and what I did about it.

## My story bank
{: #stories}

Six to eight well-prepared stories cover almost every behavioural question. These are my fourteen, with the questions each one answers.

| # | Story | Answers questions about |
|---|---|---|
| 1 | **Acting on warnings, letting on-call sleep (Wayfair, 2023):** a low-urgency alert fired 58 times in one week. I looked at its real customer and business impact, talked to business intelligence, and wrote the RFC "Avoid and act on potential future incidents" (approved): warnings go to the team's representative during working hours, are acknowledged the next business day and resolved within three. | stepping in, burnout and team health, using data, influencing without authority, process improvement |
| 2 | **Monitoring as code in payments (Wayfair):** led the initiative to move monitors and dashboards into Terraform, built shared modules, grew to 40+ projects and 300+ monitors, trained the whole Fintech & Loyalty organisation on on-call standards. | leading an initiative, driving standards across teams, measurable results, operational excellence |
| 3 | **Security incidents (Wayfair):** handled several personally, from detection and mitigation to the post-mortem; security talk for engineers; AI-assisted security analyses of sensitive-data flows. | pressure, incidents, ownership, blameless post-mortems, risk |
| 4 | **Handover to the team in India (Wayfair, 2025):** after the layoff letters at the end of January, I stayed until the end of October so everything was handed over properly and nobody was left behind; played a key role in the handover, onboarded new colleagues, built knowledge tools on NotebookLM so the knowledge stays and the new team can find answers on its own. Training "Leading Through Change". **Passion and professionalism.** | passion and professionalism, ownership, what I'm proudest of, leading through change and reorganisations, knowledge transfer, distributed teams, uncertainty |
| 5 | **A resignation threat on the board (Verbund Offener Werkstätten, 2026):** newly elected, I stayed calm when a fellow board member threatened to step down to avoid responsibility; I gave the question back to him, named the impact on trust, cleared the facts first – and we brought in external mediation. | conflict between people, difficult conversations, pressure and threats, stepping in as a new leader, getting external help |
| 6 | **Safety initiative at the lathe (35services e.V.):** risk assessment built with ideas from many members, generated checklists, mandatory induction, shared openly. | leading volunteers without authority, safety culture, turning many opinions into one result |
| 7 | **Payments SDK and sample app (Wayfair):** technical owner of the first multi-month initiative (PayPal on Android, later Klarna and Afterpay); a sample app with a stubbed backend so others could work without the full app. | technical leadership, architecture decisions, delivery, enabling others |
| 8 | **The 3D printing club at the KTG:** co-leading with Gregor, the children keep the cash book and look for sponsors, neurodivergent children with their own needs. | delegation, trust, coaching and growing people, inclusion, psychological safety |
| 9 | **Feedback I got and what I changed:** "too direct", "as much Falko as I can get in a day" → coaching in non-aggressive communication, "I" statements, leaving room for others first ([growth areas]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/feedback/' | relative_url }}#growth)). | weaknesses, receiving feedback, self-awareness, growth |
| 10 | **Managing someone out (35services e.V., board):** a member with a paid mini-job used the association's workshop and his paid hours for private work and had shaped the metal area so that only he could work there. As a board we documented the facts, brought the members together, reorganised the area through the association's own processes and stayed firm in the conversation he asked for – he eventually left. | underperformance, letting someone go, difficult conversations, fairness to the rest of the team, stepping in |
| 11 | **Follow-the-sun on-call (Wayfair):** my skip-level wasn't convinced; together with my manager I wrote an RFC with outside sources ([Increment's issue on on-call](https://increment.com/on-call/)) and our own data, and put it up for open review. | disagreeing with my boss, influencing upwards, working with the system, on-call |
| 12 | **Scrum done badly – and how I'd do it (Wayfair):** in my last team, Scrum frustrated me: the ceremonies were there, the purpose wasn't. <span class="todo">what exactly went wrong – e.g. dailies as status reports, blockers mentioned but never followed up, no sprint review with stakeholders – and what I did about it at the time</span> I still believe in the theory: structured dailies, every blocker followed up, sprint results presented every time. | how I run a team day to day, Scrum and agile, delivery, frustration with a process, what I'd do differently |
| 13 | **A Signal FAQ bot with a local LLM (35services e.V., 2026):** the workshop's open Signal group gets the same questions again and again. I built a small Kotlin service ([signal-faq-bot](https://github.com/35services/openclaw/tree/main/workspace/signal-faq-bot)) that reads the group and answers newcomers by direct message, grounded in the FAQ and the live calendar. Before answering, a chain of LLM yes/no gates decides whether a message is a question at all and whether the FAQ can answer it – otherwise it stays silent or forwards. The prompts are plain text files, the model runs locally (Ollama or Apple Intelligence), and a benchmark plus a replay of the real chat history measure how often the gates are right. | staying technical, AI/LLM experience, how I judge AI quality, side projects, what I learned recently |
| 14 | **Building a network (ifsmb.de and Wayfair):** at the schools and workshops I'm building a network all the time – I call people, visit, connect them with each other; the [network page]({{ '/network/' | relative_url }}) of this website shows it: 18 partners, around 90 projects, 19 people with a profile. At Wayfair I was well connected beyond my team: to the US colleagues <span class="todo">who, and what came out of it</span> and to the apps team (23 talks at their technical review); made community captain when a new organisation was formed. | strengths, networking, cross-team work, stakeholders, influence without authority, RACI |

## "Tell me about a challenge in the past where you had to step in as a manager"
{: #step-in}

**🎯 What they're testing:** that I notice problems early, take ownership instead of waiting, act in proportion (not as a hero who takes over everything), bring people along, and leave the team stronger afterwards. A good answer shows judgement about *when* to step in – and that I stepped back again.

<details class="collapsible" markdown="1">
<summary>🧭 How to structure the answer</summary>

1. **The problem:** what was going wrong, and how did I notice? (signals, data, someone told me)
2. **Why me:** why did I have to step in – why not let the team handle it?
3. **What I did, in order:** listen first, then decide, then explain why.
4. **What changed:** the result, with a number.
5. **Stepping back:** how I handed it back, and what the team can now do without me.
6. **Learning:** what I'd do the same, or differently.

If I wasn't the formal manager, I say so clearly: *"I wasn't the line manager, but nobody owned this, so I did."*

</details>

<details class="collapsible" open markdown="1">
<summary>⭐ Story 1: the noisy alert that woke up on-call (Wayfair, 2023) – my first choice</summary>

**Why this one:** data-driven, about the team's health, and it left a lasting process change behind.

| Step | What happened |
|---|---|
| **Situation** | One low-urgency alert fired 58 times in a single week. People on call were woken up at night for warnings, not for incidents. |
| **Task** | Nobody owned the question whether these warnings should page anyone at all – so I took it on. |
| **Action** | Looked at the real customer and business impact before deciding · found out that the same data fed important business KPIs and brought business intelligence in · wrote the RFC "Avoid and act on potential future incidents" instead of a quick fix, so the decision was shared and documented. |
| **Result** | The RFC was approved. Warnings no longer page anyone at night: they go to the team's representative during working hours, are acknowledged the next business day and resolved within three – as stories on the team's board, at most one notification per SLO per day. |
| **Learning** | A noisy alert is a bug *and* a people problem. Measuring the impact first turned an emotional topic ("on-call is annoying") into a decision everybody could agree on. |

**🗣️ Ready to say (about two minutes):**

> "In 2023, in payments at Wayfair, one low-urgency alert fired 58 times in a single week – and every time, someone on call was woken up. Nobody owned the question whether warnings like this should page people at all, so I took it on. Before changing anything, I looked at the real customer and business impact of that alert. That's when I found out the same data fed important business KPIs, so I brought business intelligence into the conversation. Instead of quietly muting the alert, I wrote an RFC, 'Avoid and act on potential future incidents', so the whole organisation could review it. It was approved: warnings now go to the team's representative during working hours, are acknowledged the next business day and fixed within three, as normal work on the board. Nobody gets paged at night for a warning anymore. What I learned: a noisy alert is a people problem as much as a technical one – and looking at the data first turned a frustrating topic into a decision everybody could support."

**❓ Be ready for:**

- *"You weren't the manager – how did you get people to follow?"* → by data, a written proposal and an open review, not by title.
- *"What would you do differently?"* <span class="todo">e.g. involve on-call engineers earlier, define a success metric up front</span>
- *"How did you know it worked?"* <span class="todo">pages per week before and after, if I remember them</span>

</details>

<details class="collapsible" markdown="1">
<summary>🤝 Story 5: a resignation threat on the board (Verbund Offener Werkstätten, 2026)</summary>

**Why this one:** conflict between people, pressure, a difficult conversation – and I had just been elected, so I had to step in without a track record in the group. It's also a good answer to "Tell me about a time someone tried to pressure you".

| Step | What happened |
|---|---|
| **Situation** | I had just been elected to the board of the Verbund Offener Werkstätten, the German network of open workshops. In a conflict, a fellow board member threatened to step down – so as not to be responsible for the decision. The threat put pressure on the rest of us. |
| **Task** | Keep the board able to act, without giving in to the pressure and without letting the conflict get personal. |
| **Action** | Stayed out of the emotions on purpose · remembered that there is a proper, lawful way to step down from a board, so the threat had a clear answer · decided we should face the question instead of avoiding it, and gave it back to him: *does he really want to step down?* If yes, we wouldn't stand in his way · told him openly that using this card to put pressure on us had an impact on trust and didn't leave a good mark · focused first on clearing the facts of the actual conflict · proposed external mediation · sought advice for myself on how to handle the relationship. |
| **Result** | He didn't step down. The threat no longer works as a way to pressure the board, and we are following up with external mediation, planned for January 2027. |
| **Learning** | A threat loses its power when you calmly take it seriously and hand the decision back. Know the rules before you need them. And: **get external help** – a mediator for the group, advice for myself. That's not weakness, it's what keeps a team working. |

**💡 Why it works:** I didn't get pulled into the emotions, I knew the rules, I named the impact on trust without attacking him, and I brought in help from outside instead of trying to solve everything myself.

**🗣️ Ready to say (about two minutes):**

> "Shortly after I was elected to the board of the Verbund Offener Werkstätten, the German network of open workshops, we had a conflict, and a fellow board member threatened to step down – so he wouldn't be responsible for the decision. That put a lot of pressure on the rest of us. I tried hard not to get pulled into the emotions. I knew there is a proper, lawful way to step down from a board, so I suggested we face the question instead of avoiding it, and give it back to him: did he really want to step down? If yes, we wouldn't stand in his way. At the same time we told him honestly that using resignation as a way to pressure us had an impact on trust. Then we went back to clearing the facts of the actual conflict. He stayed – and we are now working with an external mediator, which I value a lot. I also sought advice for myself on how to handle the relationship. What I learned: a threat loses its power when you calmly take it seriously and hand the decision back – and getting external help is a strength, not a weakness."

**❓ Be ready for:**

- *"Wasn't it risky? What if he had stepped down?"* → it would have been hard, but it would also have cleared the path forward. A board that can be pressured by threats can't work either.
- *"How do you work with someone after that?"* → keep it about facts and roles, give trust a chance to grow back, and let the mediation do its work. And honestly: *"I can be emotional in the moment – I care a lot – but I'm also a good forgiver. Once something is cleared up, it's done for me, and I don't hold grudges. That's what makes it possible to keep working together."*
- *"How did the other board members react?"* → differently: one colleague was much more direct about the emotional side. Part of my role was to keep the conversation on the facts, so everybody could stay in it. Mediation gives room for both.
- *"How does this translate to a company?"* → an engineer who threatens to quit to win an argument: stay calm, take it seriously ("is that what you want?"), don't let it decide the matter, talk about the impact on trust in a 1:1, and bring in HR or a mediator if it keeps happening.

</details>

<details class="collapsible" markdown="1">
<summary>👥 Story 10: managing someone out (35services e.V., as a board member)</summary>

**Why this one:** the closest I have to "a team member whose performance didn't improve, despite a plan and support, and who had to be managed out". My people leadership of the last years comes from volunteering – I was an individual contributor in my day job – so I say that openly first:

> "In my last role I was an individual contributor, so my people leadership of the last years comes from volunteering, as a board member of a neighbourhood workshop association."

| Step | What happened |
|---|---|
| **Situation** | A member who also had a paid mini-job with the association used the workshop and his paid hours for private work. Over time he had shaped the metal area so that it only suited him – other members couldn't really work there. Only later did we realise how far he had bent the rules. |
| **Task** | As the board, we were responsible for the association's money and for a workshop that is open to all members. Looking away would have been unfair to everyone else. |
| **Action** | Tried to work with him first · documented the facts, without judging · brought the members together and reorganised the metal area through the association's own processes, so it was a decision of the association, not of one person against another · led by example in the rework · when he asked for a conversation with the whole board, we went in prepared, kept it to the facts and to what the association needs, and stayed firm · when we realised how far he had bent the rules, we chose not to make it bigger than necessary, to avoid bad blood in the neighbourhood. |
| **Result** | He eventually left, because the circumstances no longer fit him. <span class="todo">what changed afterwards: how many members use the metal area now, what the hours of the mini-job go to</span> |
| **Learning** | Facts and a transparent process protect everybody – the association, the rest of the team and also the person concerned. Experience and seniority don't replace the rules that apply to everyone. Discretion matters too: the goal was a working association, not a public fight. Next time I would address it earlier, one-on-one, with a clear expectation and a date. |

**💡 Why it works:** I didn't look away, I based it on facts, I let the association's own process make the decision, and I stayed steady under pressure. I'm proud of how I handled it.

**🗣️ Ready to say (about two minutes):**

> "In my last role I was an individual contributor, so this one is from volunteering. I was on the board of a neighbourhood workshop association. One member also had a paid mini-job with us, and it turned out he was using the workshop and his paid hours for private work. We tried to work with him first. Over time he had also shaped the metal area so that only he could really work there. As a board we were responsible for the association's money and for a workshop that's open to everyone, so we couldn't look away. We documented the facts first, without judging. Then, instead of making it one person against another, we brought the members together and reorganised the metal area through the association's own processes – and I helped with the rework myself. He disagreed strongly and asked for a conversation with the whole board. We went in prepared, kept it to the facts and to what the association needs, and stayed firm. In the end he left, because the setup no longer fit him. Only later did we see how far he had bent the rules – and we chose not to make it bigger than necessary, to avoid bad blood in the neighbourhood. What I took from it: facts and a transparent process protect everybody, including the person concerned. In a company, that's what a performance plan is for – clear expectations, real support, a fair timeline, together with HR – and if it doesn't work, a respectful separation. And next time I'd raise it earlier, one-on-one. Looking back, I'm proud of how I handled it: I didn't look away, I based it on facts, I let the association's own process make the decision, and I stayed steady under pressure."

**❓ Be ready for:**

- *"Did he get a chance to change?"* → yes, we tried to work with him first. <span class="todo">how exactly: what we offered or asked, and when</span>
- *"How did you keep it from becoming personal?"* → facts written down, the decision made by the association's process, not by me alone, and a conversation about what the association needs instead of about him.
- *"How does this translate to a company?"* → early feedback, a performance improvement plan with clear and measurable goals, support and a date, documentation, HR involved from the start, and fairness to the rest of the team throughout. If it doesn't work out: a respectful, well-prepared separation.

**⚠️ Leave out:** his age and the "he played the experience card" part. In an interview, age in a performance story can sound like bias – the facts are strong enough on their own.

</details>

## Question bank
{: #questions}

The questions that come up most often in EM interviews, grouped by topic. Click a question to open my answer: what the interviewer is really looking for, where my answer comes from, and for some a version that's ready to say.

### Getting to know me
{: #questions-intro}

<details class="collapsible" markdown="1">
<summary>"Tell me about yourself."</summary>

A 90-second story, not the CV: payments engineer at Wayfair who kept ending up in leadership work (monitoring as code, on-call standards, knowledge sharing, handover) → volunteer leadership on two NGO boards and in school clubs → now back into engineering management. End with why this role.

</details>
<details class="collapsible" markdown="1">
<summary>"What are you most proud of in your career?"</summary>

**The handover at Wayfair (story 4)** – passion and professionalism: when everyone in Berlin was laid off, I stayed until the end so that everything was handed over properly and nobody was left behind, and I built knowledge tools so the new team could find answers without us. From volunteering: **story 10** – firm and fair.

</details>

<details class="collapsible" markdown="1">
<summary>"Why engineering management (again)?"</summary>

Because what motivates me is the team's success, not my own code: clearing the way, making work visible, people growing. [Servant leadership]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/' | relative_url }}#dayjob).

</details>
<details class="collapsible" markdown="1">
<summary>"Why this company?"</summary>

<span class="todo">Product, mission, team, tech stack – researched before Wednesday</span>

</details>
<details class="collapsible" markdown="1">
<summary>"Why did you leave Wayfair, and what have you been doing since?"</summary>

Short, factual, no bitterness – and turn it into a story about ownership:
> "Wayfair laid off everyone in Berlin: we got the letters at the end of January 2025, and our work was handed over until the end of October. I could have left earlier, but I stayed until the end, because I wanted everything to be handed over properly – I didn't want anyone to be left behind, neither my colleagues nor the team taking over. I also enjoyed the challenge: I went deep into knowledge sharing and built knowledge tools on Google's NotebookLM, so the new team could ask questions about our systems and documentation instead of depending on us. That made my documentation a lot better, too. Since then I've led the 3D printing clubs at schools, joined the board of the Verbund Offener Werkstätten and worked on client projects – leadership without a title – and now I want to bring that back into an engineering team."

**💡 Why it works:** the whole Berlin site was laid off, so it is not about my performance; staying nine months shows passion and professionalism – loyalty and ownership – and the knowledge tools show I make myself replaceable on purpose.

**❓ Be ready for:** "What exactly did you hand over, and how did you know it worked?" <span class="todo">a concrete example: a system, a question the new team answered on its own</span>

</details>
<details class="collapsible" markdown="1">
<summary>"Describe your management style."</summary>

Servant leader: work for the team, listen first, trust plus safety, close to the details without taking work away, celebrate success.

</details>
<details class="collapsible" markdown="1">
<summary>"What's your biggest strength?"</summary>
{: #networking}

> "Building a network – and keeping it alive. The interactions with people really matter to me: I pick up the phone, I visit, I connect people who should know each other. Right now I'm doing that across schools, open workshops and companies in Berlin – the website I built for it shows the network as a graph, with 18 partners and around 90 projects. At Wayfair it was the same: I was well connected beyond my own team – to the colleagues in the US and to the apps team, where I gave 23 talks in their technical review – and when a new organisation was formed, I was made community captain. For a manager that matters, because most problems in a team are solved outside the team: a dependency, a decision, someone who knows the answer. And a network only helps if it's clear who does what – so when several teams are involved, I like to write it down, for example as a RACI: who's responsible, who's accountable, who needs to be consulted and who just needs to be informed."

**💡 Why it works:** a strength with evidence from two worlds (company and volunteering) and a reason why it matters for the role. RACI shows it's not just being friendly – it turns contacts into clear agreements. Colleagues confirm it: *"very good at organising people around you and processes"* (see "What would your team say about you?" right below).

**❓ Be ready for:**

- *"Give me an example where your network solved a problem."* → <span class="todo">a concrete one – e.g. from the US team at Wayfair, or a school/workshop connection</span>; story 1 also fits (I brought business intelligence into the alert question).
- *"Where did you use RACI?"* → <span class="todo">a real example – e.g. the handover to India (story 4), the monitoring standards (story 2) or the board</span>
- *"How do you keep a network alive when you're busy?"* → regular calls even without a reason, thank people publicly, give before I ask – and write down who knows what, as on the website.

</details>
<details class="collapsible" markdown="1">
<summary>"What would your team say about you?"</summary>

I didn't want to guess, so in December 2026 I asked former colleagues from Wayfair: *"If you had been my engineering manager – what would my team say about me?"* (answers lightly edited for grammar):

> "Your team would say that you're very good at organising people around you and processes."

> "Your team would say that you're able to say unpleasant but true things – the ones that nobody wants to say, but that need to be said – and still remain likeable."

> "You treat people evenly, you're a good listener and you lead people by example. You don't hesitate to take on any challenge, and you fill gaps on the go. You try to bring everyone to the same baseline and give everyone the opportunity to speak, softly pushing them into the spotlight. Most importantly, you try to build a safe environment, encouraging people to experiment in a controlled way."

**🗣️ Ready to say:**

> "I actually asked some former colleagues that question last week, because I didn't want to guess. Three things came back. First, that I'm good at organising people and processes around me. Second, that I say the unpleasant things that need to be said – and stay likeable while doing it. And third, the one I'm proudest of: that I give everyone a voice, softly push people into the spotlight, and build a safe environment where people can experiment. My reviews say the same about knowledge sharing and bringing people together. The honest flip side, also from my reviews: being direct can come across as too direct, so I've worked on 'I' statements and on leaving room for others first."

**💡 Why it works:** real voices instead of my own opinion, and *asking* was the right move – seeking feedback is one of my growth areas, and this shows I act on it. "Unpleasant but true, and still likeable" connects my strength and my growth area in one honest story.

More quotes in [what my reviews say]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/feedback/' | relative_url }}).

</details>

### People and team
{: #questions-people}

<details class="collapsible" markdown="1">
<summary>"How do you run 1:1s?"</summary>

Weekly or every two weeks, 30 minutes, the engineer's agenda first; a mix of what's in the way, how they feel, career and feedback in both directions; notes that both can see; never cancel, move instead. See [1:1s](#topics-people).

</details>
<details class="collapsible" markdown="1">
<summary>"Tell me about a time you dealt with an underperformer."</summary>

They want: early, private, specific feedback; finding the cause first (skills, motivation, private situation, unclear expectations); a clear plan with dates; documentation; and fairness to the rest of the team. My self-assessment says I have no formal performance plans yet – be honest, describe how I'd do it, and use the closest real example: **story 10**, the mini-job member at 35services (see [the step-in section](#step-in)).

</details>
<details class="collapsible" markdown="1">
<summary>"How do you grow a high performer / help someone get promoted?"</summary>

Find out what they want, give them stretch work with visibility, sponsor them where they're not in the room, write down the evidence against the career ladder.

</details>
<details class="collapsible" markdown="1">
<summary>"Two engineers disagree strongly. What do you do?"</summary>

Talk to each first, then together; bring it back to the matter and the data; decide who decides (knowledge hierarchy); disagree and commit; follow up. Story 5.

</details>
<details class="collapsible" markdown="1">
<summary>"How do you build psychological safety?"</summary>

Admit my own mistakes first, blameless post-mortems, thank people for bad news, retros in changing formats, ask quiet people directly but privately.

</details>
<details class="collapsible" markdown="1">
<summary>"How do you hire?"</summary>

Clear role and scorecard first, structured interviews with the same questions for everyone, diverse panel, decide on evidence, a good candidate experience, onboarding plan before day one.

</details>
<details class="collapsible" markdown="1">
<summary>"How do you onboard new engineers?"</summary>

Start with my own habit, then the structure:
> "I always document my own onboarding – every question I had, every step that wasn't written down – so the path is easier for the next person. At 35services I do the same: I write down what happened, after every onboarding. It's simple, but effective: the process grows with every person who goes through it, instead of being designed once at a desk. At Wayfair I onboarded colleagues around the world so they were productive in the payments SDK from day one. As a manager I add the structure around it: a buddy, a first small change shipped in the first week, a 30/60/90-day plan we agree on together – and every newcomer improves the onboarding documentation for the next one, because they see the gaps best."

**💡 Why it works:** it shows a habit, not a theory, and the same idea as the rest of my work – write it down, make the next time easier.

**❓ Be ready for:** "How do you know an onboarding went well?" → time to the first change in production, the newcomer's own feedback after 30 days, and how many questions the docs answered without me.

</details>
<details class="collapsible" markdown="1">
<summary>"How do you keep a remote or distributed team together?"</summary>

Clear agreements first, overlap hours, written decisions, good audio, regular in-person time, fun events. My [in-person / online setup]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/' | relative_url }}#dayjob) and the retro toolbox.

</details>
<details class="collapsible" markdown="1">
<summary>"How do you notice and prevent burnout?"</summary>

> "By asking, regularly – and by making it easy to answer honestly. At Wayfair our skip-level manager ran a simple exercise: everyone rated their mood with a traffic light – green, yellow or red. Very mechanical, but it felt effective: a 'yellow' is easy to say when nobody has to find the right words, and it starts the conversation. That it came from the skip-level helped, too – people were more honest with someone who didn't write their review. As a manager I'd do both: a quick mood check in team meetings or 1:1s, and ask my own manager to do skip-levels with my team. Besides asking, I watch the signals: on-call load and pages at night, messages after hours, sick days, a quiet person getting quieter. And then I fix the cause, not just the symptom – like the noisy alert that woke people up 58 times in one week."

**💡 Why it works:** a real example I experienced, a simple tool, the insight *why* it worked (safety to be honest), and a link to a story where I fixed the cause (story 1).

**❓ Be ready for:** *"What do you do when someone says red?"* → thank them, talk one-on-one soon, listen first, then take load off for real (priorities, on-call, scope) – and check in again.

</details>
<details class="collapsible" markdown="1">
<summary>"Have you ever had to let someone go?"</summary>

Not as a line manager in a company, but as a board member: **story 10**, the mini-job member who used the association for private work and eventually left (see [the step-in section](#step-in)). Then how I'd do it in a company: documented, fair, respectful, with HR from the start – and never as a surprise for the person.

</details>

### Feedback and self-reflection
{: #questions-feedback}

<details class="collapsible" markdown="1">
<summary>"Give an example of difficult feedback you gave."</summary>

SBI: situation, behaviour, impact – my "I" statements. Private, soon, specific, then listen.

</details>
<details class="collapsible" markdown="1">
<summary>"What's the most useful feedback you've received?"</summary>

"Too direct" and "as much Falko as I can get in a day" → coaching, "I" statements, leaving room for others (story 9).

</details>
<details class="collapsible" markdown="1">
<summary>"What's your biggest weakness?"</summary>

A real one with what I do about it: I can get into details and threads that aren't the most critical ones → todos sorted by urgency and importance, and asking "is this the most important thing right now?". Or: being too direct → see above.

Or, with its upside: *"I can be emotional – I care a lot about the people and the work, and in a conflict I feel it. I've learned to notice that and to step back before I react: in the conflict on the board I deliberately stayed out of the emotions (story 5). The other side of it: I'm a good forgiver. Once something is cleared up, it's done for me – I don't hold grudges, and people get a fresh start."*

**💡 Why it works:** it's a real trait, it shows I know myself and manage it, and it ends on something a team values: a manager who doesn't hold grudges.

</details>
<details class="collapsible" markdown="1">
<summary>"Tell me about a failure."</summary>

<span class="todo">a real failure with a learning – e.g. a pull request that did too many things at once, or a project I should have broken into smaller deliverables (both from the reviews)</span>

</details>

### Execution and delivery
{: #questions-delivery}

<details class="collapsible" markdown="1">
<summary>"How do you prioritise when everything is urgent?"</summary>

Impact and urgency (Eisenhower), the cost of delay, agree on it with product, make it visible, say clearly what won't happen.

</details>
<details class="collapsible" markdown="1">
<summary>"Tell me about a project that was late. What did you do?"</summary>

Tell stakeholders early, cut scope rather than quality, find the root cause, adjust planning next time. Feedback from my reviews: break big initiatives into independent end-to-end deliverables.

</details>
<details class="collapsible" markdown="1">
<summary>"How do you balance technical debt and features?"</summary>

A fixed share of capacity (e.g. 20 %), debt tied to business impact (incidents, slower delivery), the boy scout rule, track it visibly.

</details>
<details class="collapsible" markdown="1">
<summary>"How do you measure your team's performance?"</summary>

Team-level outcomes, not individual output: DORA metrics, SLOs, customer impact, team health. Never lines of code or story points per person. See [metrics](#topics-delivery).

</details>
<details class="collapsible" markdown="1">
<summary>"How do you estimate and plan?"</summary>

Rough sizes, ranges instead of single dates, re-plan with data, small increments. My self-assessment says: no sprints or estimates with a team yet – mention the client projects I planned and tracked.

</details>
<details class="collapsible" markdown="1">
<summary>"How do you run Scrum? What's your view on agile?"</summary>
{: #scrum}

> "I believe in Scrum as it's meant – and in my last team I saw how frustrating it gets when only the rituals are left. <span class="todo">one or two sentences on what went wrong, without blaming anyone</span> So here's how I'd run it. The daily is structured and short: we walk the board from right to left – what's closest to done first – and the main question is 'what's blocking us?', not a status report to the manager. Every blocker gets an owner, and I follow up the same day; if it's still there tomorrow, it's my job to escalate. At the end of every sprint we present the results to stakeholders – and everything can be presented: a migration, an infrastructure change or a monitor can be shown as a dashboard, a before-and-after graph or an alert that no longer fires. That keeps work visible and the team proud of it. And the retro ends with one or two actions with an owner, which we check at the start of the next retro."

**💡 Why it works:** shows that I know the theory *and* have felt the failure modes – and turns frustration into a concrete plan. Say "I saw", not "they did it wrong": no blaming the old employer.

**❓ Be ready for:**

- *"What did you do about it back then?"* → <span class="todo">honest answer – e.g. raised it in a retro, suggested a change, or what I'd do differently today</span>
- *"What if the team doesn't like Scrum?"* → ask why first; the process serves the team, not the other way round. For interrupt-driven work like on-call or operations, Kanban with WIP limits often fits better – the principles stay: visible work, blockers followed up, results shown.
- *"What's a sprint goal for you?"* → one sentence the team commits to and stakeholders understand – not the list of tickets.

</details>
<details class="collapsible" markdown="1">
<summary>"Walk me through how you handle a production incident."</summary>

Clear incident commander, communicate early, mitigate first and understand later, blameless post-mortem with owners and dates. Strong ground for me (stories 2 and 3).

</details>
<details class="collapsible" markdown="1">
<summary>"How do you say no to a stakeholder?"</summary>

"Not now" with a reason and an alternative; show the trade-off; escalate together if needed.

</details>

### Technical leadership
{: #questions-technical}

<details class="collapsible" markdown="1">
<summary>"How do you approach a problem you haven't solved before?"</summary>

> "First I make sure I've really identified the problem: what's going on, what the data says, and what 'solved' would look like. Then, before building anything, I look at how others have solved it – I don't want to reinvent the wheel. I combine AI tools, to explore quickly and get a map of the options, with sources I trust, like books and Increment, Stripe's magazine on how teams build and run software, for the experience behind those options. Most problems have been solved somewhere; my job is to find the solution that fits us, adapt it and explain why. The follow-the-sun RFC at Wayfair is an example: Increment's issue on on-call, plus our own incident data."

**💡 Why it works:** confident about finding the problem, humble about the solution – and fast, because it builds on what already exists. Using AI *and* trusted sources shows judgement, not blind trust in either.

**❓ Be ready for:**

- *"How do you know an AI answer is right?"* → every claim backed by code or a source I can check, as in my AI-assisted security analyses at Wayfair, and cross-checked against books and primary sources.
- *"When do you build your own solution after all?"* → when nothing out there fits our constraints, or it's our core – and then I write down why.

</details>

<details class="collapsible" markdown="1">
<summary>"How do you stay up to date?"</summary>

> "Honestly, right now most of my learning happens by building: I'm putting a lot of time into this website and into documenting all the work at the schools and workshops, and I use AI tools every day for it. When I hit a problem, I go to sources like Increment or a book on the topic, rather than following everything all the time. But as an engineer and as a manager I strongly believe in taking time to learn – and in a team I'd always build knowledge sharing into the work: lunch-and-learns, a regular technical review where people present what they built or learned, coding katas, written docs. At Wayfair I gave 23 talks in another team's technical review and organised katas, so I've seen how much a team gets out of it."

**💡 Why it works:** honest instead of a list of blogs I don't really read – interviewers often follow up with "what did you read last?". It turns the answer to what matters for a manager: creating time and rituals for the team to learn.

**❓ Be ready for:** *"What's the last thing you learned?"* <span class="todo">something concrete from building ifsmb.de, e.g. end-to-end tests with a fake GitHub, three-way merges in the browser, federation between websites</span> · *"How would you make time for learning in a busy team?"* → one afternoon every two weeks for self-study, blocked in everyone's calendar and protected like any other commitment. In return, I ask for something the whole team gets: an internal blog post or a short knowledge-sharing session. That way learning time turns into team knowledge, not just individual knowledge.

</details>

<details class="collapsible" markdown="1">
<summary>"What have you built recently? Do you have hands-on experience with LLMs?"</summary>
{: #bot}

> "Yes – my most relevant one is a Signal bot for 35services, the open workshop where I'm on the board. Our open Signal group gets the same questions again and again: when are you open, can I solder there, is there a workshop this week. So I built a small Kotlin service that reads the group and answers newcomers by direct message, grounded in our FAQ and the live calendar. The interesting part wasn't the answering – it was deciding *when not to answer*. Before a reply, the message runs through a chain of small LLM yes/no gates: is this a question at all, or just chat? Can the FAQ answer it, or is it a repair question a human should take? If in doubt, the bot stays silent or says 'I'll forward your question' instead of guessing. The prompts are plain text files, so anyone can tune them without touching code, and the model runs locally – nobody's messages leave our machine. And to know whether it works, I built a benchmark and a replay of the real chat history through the gates, so I can measure how often they're right before I trust them."

**💡 Why it works:** concrete and recent, and it shows the judgement a VP cares about with AI: privacy (local model), a safe fallback instead of hallucinations, and measuring quality before rollout – the same questions as for AI tools in a team ([AI reading](#reading-ai)).

**❓ Be ready for:**

- *"Why a local model?"* → members' phone numbers and messages; no costs per message; good enough for yes/no classification. Trade-off: slower and weaker than a big cloud model – fine for a queue of a few messages a day.
- *"How good is it?"* → <span class="todo">current benchmark numbers / is it live yet?</span> – the honest answer is: still being tuned with real messages, and that's the point of the benchmark.
- *"What would you do differently in a company?"* → the same pattern at a bigger scale: an evaluation set first, a human fallback, logging of every decision, and someone who owns the prompts.
- *"Did you write it yourself?"* → with AI coding tools, the way I'd want a team to use them: I own the design and review every change; tests and a CLI to try each gate on its own.

</details>
<details class="collapsible" markdown="1">
<summary>"How technical should an EM be?"</summary>

Technical enough to ask the right questions, judge risks and unblock people – not the person who writes the critical code. My "close to the details" without taking work away.

</details>
<details class="collapsible" markdown="1">
<summary>"Tell me about an architecture decision you were part of."</summary>

Payments SDK and the sample app (story 7); the shared modules for monitors (story 2).

</details>
<details class="collapsible" markdown="1">
<summary>"Design a system for …"</summary>

Possible in a design round: clarify requirements and scale first, then API, data, components, failure modes, monitoring, security. Talk out loud, name trade-offs. Refresh: [system design](#topics-technical).

</details>
<details class="collapsible" markdown="1">
<summary>"How do you introduce AI coding tools into a team?"</summary>

I led the agentic AI coding initiative at Wayfair: try, share what works, clear rules for review, security and transparency about AI-generated code, measure the effect.

</details>
<details class="collapsible" markdown="1">
<summary>"How do you make sure security isn't forgotten?"</summary>

Part of the definition of done, OWASP, threat modelling in design, least logging, follow sensitive data end to end (story 3).

</details>

### Stakeholders and organisation
{: #questions-stakeholders}

<details class="collapsible" markdown="1">
<summary>"How do you work with product managers?"</summary>

Partners, not customers: product owns the *what* and *why*, engineering the *how* and *when*; shared goals, regular sync, disagree in private.

</details>
<details class="collapsible" markdown="1">
<summary>"Tell me about a disagreement with your own manager."</summary>

Understand the why first, then use the system: an RFC in the open, with data and outside sources – then disagree and commit. **Story 11**, the follow-the-sun RFC (see [the VP section](#vp)). From the boards: facts, in person, a written summary.

</details>
<details class="collapsible" markdown="1">
<summary>"How do you influence without authority?"</summary>

Data, written proposals, open review (RFC in story 1, monitoring standards across teams in story 2, 23 talks at the app technical review). And relationships before I need them: my network (story 14, [biggest strength](#networking)), with a RACI when several teams have to agree on who decides.

</details>
<details class="collapsible" markdown="1">
<summary>"How do you communicate upwards?"</summary>

No surprises: early heads-up on risks, regular short updates, decisions with the options I considered.

</details>

### Hypothetical scenarios
{: #questions-scenarios}

<details class="collapsible" markdown="1">
<summary>"What do you do in your first 90 days?"</summary>

First 30: listen – 1:1s with everyone, stakeholders, the code, incidents, metrics; change nothing big. Days 30–60: pick one or two quick wins the team asks for. Days 60–90: share what I learned and a plan, agreed with the team and my manager.

</details>
<details class="collapsible" markdown="1">
<summary>"Your team has missed its sprint goals three times in a row."</summary>

Look at the data before judging: scope creep, interruptions, unclear stories, dependencies, estimates? Ask the team in a retro. Fix the system, not the people.

</details>
<details class="collapsible" markdown="1">
<summary>"A senior engineer wants to rewrite a large system."</summary>

Take it seriously, ask for the problem behind it, an RFC with options, incremental migration instead of a big bang, a success metric.

</details>
<details class="collapsible" markdown="1">
<summary>"An engineer asks you for a raise."</summary>

Listen, be honest about the process and timing, collect evidence against the ladder, follow up with a date – never promise what I can't decide.

</details>
<details class="collapsible" markdown="1">
<summary>"Your best engineer wants to leave."</summary>

Find out why, stay a sponsor whatever they decide, make sure knowledge isn't in one head.

</details>

## Topics to refresh
{: #topics}

The knowledge areas EM interviews often assume, with short notes. The ✅ topics are strong ground for me; the others are worth an hour of reading before Wednesday.

### People management
{: #topics-people}

- **1:1s:** the engineer's meeting, not a status update. Questions that work: "What's in your way?", "What would you change if you were me?", "What do you want to learn next?"
- **Career ladders and levels:** know how a typical ladder looks (junior → mid → senior → staff/principal, the parallel manager track) and how promotions are argued with evidence.
- **Performance reviews and calibration:** reviews compared across teams so ratings are fair; evidence collected all year, not the week before.
- **Performance improvement plans (PIP):** clear expectations, support, dates, documentation – started only after earlier, informal feedback.
- **Hiring:** structured interviews, scorecards, avoiding bias, selling the role, closing candidates.
- **Delegation:** Situational Leadership (directing → coaching → supporting → delegating, depending on the person and task); delegation levels or "delegation poker".
- **Feedback models:** SBI (situation – behaviour – impact), Radical Candor (care personally, challenge directly). ✅ I use "I" statements.
- **Team development:** Tuckman (forming, storming, norming, performing); psychological safety (Amy Edmondson; Google's Project Aristotle found it the strongest factor of effective teams). ✅
- **Coaching:** asking instead of telling (GROW model: goal, reality, options, will). ✅ Training "Coaching at Wayfair".

### Delivery and process
{: #topics-delivery}

- **DORA metrics:** deployment frequency, lead time for changes, change failure rate, time to restore service – measure the team and the system, not individuals.
- **SPACE framework:** satisfaction, performance, activity, communication, efficiency – productivity has more than one dimension.
- **Scrum and Kanban:** sprints vs. flow, WIP limits, what each ceremony is for. ✅ My view: [how I'd run Scrum](#scrum).
- **Planning:** roadmaps, OKRs (objectives and key results), estimates as ranges, the cost of delay.
- **Technical debt:** making it visible, a fixed budget, tying it to business impact.
- **Decision records:** RFCs and architecture decision records (ADRs); RACI or DACI for who decides. ✅ RFCs, knowledge and competence hierarchies; RACI as part of [my networking answer](#networking).

### Operations
{: #topics-operations}

- ✅ **SLIs, SLOs, error budgets:** what customers feel, the target, and how much failure is allowed before reliability work comes first.
- ✅ **Incident management:** incident commander, communication, mitigation, blameless post-mortem (training "Postmortem Process Training").
- ✅ **On-call health:** actionable alerts only, runbooks, follow-the-sun, fair rotation.

### Technical depth
{: #topics-technical}

- **System design basics:** load balancing, caching, databases (SQL vs. NoSQL, replication, sharding), queues and events, idempotency (✅ payments), consistency trade-offs, rate limiting.
- ✅ **Security:** OWASP Top 10 and Mobile Top 10, threat modelling, privacy by design.
- **AI in engineering teams (2026):** agentic coding tools, review rules for AI-generated code, security and data policies, measuring the effect instead of guessing. ✅ led the initiative at Wayfair.
- **Team topologies:** stream-aligned, platform, enabling and complicated-subsystem teams; cognitive load; Conway's law.

### Working in Germany
{: #topics-germany}

Interviewers at German companies sometimes check that a manager knows the rules of the game:

- **Works council (Betriebsrat):** has co-determination rights, for example on hiring processes and on any technical system that can monitor employees' performance – including dashboards of individual metrics.
- **Working time:** rest periods between shifts and rules for on-call (Rufbereitschaft) – on-call schedules have to respect them.
- **Probation, notice periods and references (Arbeitszeugnis):** how they work and what a manager writes.
- **GDPR for employee data:** performance data, logs and tools that process personal data.

### Recommended reading
{: #reading}

- Camille Fournier: *The Manager's Path* – the classic for new and returning EMs.
- Will Larson: *An Elegant Puzzle* – systems of engineering management, team sizing, planning.
- Kim Scott: *Radical Candor* – feedback.
- L. David Marquet: *Turn the Ship Around!* – leader-leader, giving control away; close to servant leadership.
- Nicole Forsgren, Jez Humble, Gene Kim: *Accelerate* – the research behind the DORA metrics.
- Matthew Skelton, Manuel Pais: *Team Topologies* – team structures and cognitive load.
- Lara Hogan: *Resilient Management* – 1:1s, feedback and team needs, short and practical.
- [Increment](https://increment.com/) – Stripe's magazine about how teams build and operate software, one topic per issue; the [issue on on-call](https://increment.com/on-call/) inspired the follow-the-sun RFC. A favourite of mine.

## Questions to ask them
{: #ask}

Good questions show what I care about. Pick three or four for each conversation.

- What does success look like for this role after six months and after a year?
- What's the biggest challenge the team has right now? Why is the position open?
- How big is the team, how senior, and how is it distributed?
- How are decisions made between product, design and engineering?
- How do you handle on-call and incidents? How often does the team get paged at night?
- How do you measure the team's success?
- How are career growth and promotions handled for engineers – and for managers?
- How much time does an EM here spend on technical work, on people and on process?
- How is the team using AI tools today?
- What do you like most about working here, and what would you change?

## Checklist for the day
{: #checklist}

- [ ] Research the company: product, business model, recent news, tech blog, the interviewers on LinkedIn. <span class="todo">company</span>
- [ ] Practise "Tell me about yourself" out loud (90 seconds) and the step-in story (two minutes).
- [ ] Fill in the <span class="todo">todo</span> places in the story bank.
- [ ] Have numbers ready: team sizes, 58 alerts a week, 40+ projects and 300+ monitors, 23 talks, four years at Wayfair.
- [ ] Salary expectation, notice period and earliest start date ready. <span class="todo">numbers</span>
- [ ] Video setup tested: audio, camera, light, quiet room – my strength, so let it show.
- [ ] Questions to ask them picked for each conversation.
- [ ] Afterwards: write down every question I was asked and how it went, and send a short thank-you.

## Reading list
{: #reading-list}

Articles I collected over the years that sharpen the answers above – sorted by how much they help in this interview. The books are under [recommended reading](#reading).

### AI in engineering teams
{: #reading-ai}

- [When AI writes almost all code, what happens to software engineering?](https://newsletter.pragmaticengineer.com/p/when-ai-writes-almost-all-code-what) – The Pragmatic Engineer, January 2026. Less value in typing code and knowing a stack, more in what makes a good engineer: understanding the problem, design, review, tests, product sense; weak practices hurt sooner. → *"What changes for engineers?"*
- [The hidden technical debt of agentic engineering](https://thenewstack.io/hidden-agentic-technical-debt/) – The New Stack, April 2026. The agent is the small part; around it: integrations and credentials, context, a registry of agents, measurement, human-in-the-loop, governance and cost, orchestration. → the risks a VP worries about, and *"Is it worth the money?"*
- [Research: The Hidden Penalty of Using AI at Work](https://hbr.org/2025/08/research-the-hidden-penalty-of-using-ai-at-work) – Harvard Business Review, August 2025. A year after the rollout of a coding assistant, only 41 % of engineers had tried it – women 31 %, engineers over 40 39 %. Adoption is a people problem, not a licence problem. → *"How do you introduce AI tools into a team?"*

### Delegation and ownership
{: #reading-delegation}

- [Volunteering vs Assigning](https://www.peterkappus.com/blog/volunteering-vs-assigning/) – Peter Kappus. An assigned task stays the assigner's; a task someone volunteers for is theirs. Make the work visible, explain why, then wait – and endure the silence. → *"How do you delegate?"*, and my growth area of leaving room for others first (story 9)
- [The Holiday Test](https://www.patkua.com/blog/the-holiday-test/) – Pat Kua. A team is high-performing when I can take one or two weeks off without checking messages: shadowing, checklists, delegating, telling others whom to ask. → *"Where do you see yourself?"*, *"What does success look like?"*, story 4
- [How do I grow ownership?](https://rakowskibartosz.medium.com/how-do-i-grow-ownership-18dc4eeeede0) – Bartosz Rakowski. Say what you expect, start with facts without interpretation, be curious about the reasons, let the person drive the change – and look at the system that rewards the old behaviour. → *"Tell me about an underperformer"*, story 10
- ["Your promotion to engineering manager isn't one"](https://www.linkedin.com/posts/malteubl_hard-pill-to-swallow-your-promotion-to-activity-7157076123174981632-IFnH) – Malte Ubl. Management is a career reset, not a promotion, with its own skills: hiring, leverage, delegating, feedback, writing every day, team meetings, 1:1s. → *"Why management again?"* and a checklist of what to refresh

### Decisions, incidents and culture
{: #reading-culture}

- [How to build a proposal culture on your team](https://hamiltonulmer.com/writing/building-a-proposal-culture) – Hamilton Ulmer. Written proposals, feedback async by default so quiet people and other time zones get a say, the writer owns the outcome. → my RFCs (stories 1 and 11), *"How do you influence without authority?"*
- [How, Not Why: An Alternative to the Five Whys for Post-Mortems](https://engineering.salesforce.com/how-not-why-an-alternative-to-the-five-whys-for-post-mortems-4518098cca17) – Robert Blumen, Salesforce Engineering. Complex systems fail in complex ways: several contributing causes, no single root cause, "human error" is a symptom. Ask *how* the system failed. → *"Walk me through an incident"*, stories 1 and 3
- [Amazon's Leadership Principles](https://www.amazon.jobs/content/en/our-workplace/leadership-principles) – a common vocabulary for leadership interviews: ownership, dive deep, earn trust ("vocally self-critical"), have backbone – disagree and commit. → check which story shows which principle

### Context
{: #reading-context}

- [The end of 0% interest rates: what the new normal means for software engineers](https://newsletter.pragmaticengineer.com/p/zirp-software-engineers) – The Pragmatic Engineer, February 2024. More pressure on profitability, fewer open roles, slower promotions. → a question to ask: *"How is headcount planned for next year?"*

[← Back to the challenge „Wie kann man an vielen Schulen wirken?“ (Dayjob)]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/' | relative_url }}#dayjob){: .back-link}
