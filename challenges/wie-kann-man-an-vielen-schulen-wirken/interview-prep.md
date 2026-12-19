---
layout: page
title: Preparing for an engineering manager interview
lead: The questions engineering manager interviews usually ask, my stories for them, and the topics worth refreshing after some time away from management.
permalink: /challenges/wie-kann-man-an-vielen-schulen-wirken/interview-prep/
linked: [/challenges/wie-kann-man-an-vielen-schulen-wirken/, /challenges/wie-kann-man-an-vielen-schulen-wirken/feedback/, /challenges/wie-kann-man-an-vielen-schulen-wirken/certificates/, /challenges/wie-kann-man-an-vielen-schulen-wirken/reference-letter/, /projects/vorstand-beim-vow/, /projects/3d-druck-ag-ktg/, /team/falko-richter/]
uuid: 2bcde966-aede-46cc-97b8-8f828a95e2fa
---

It's been a while since I last worked as a manager, so this is my preparation sheet: how engineering manager (EM) interviews usually work, the questions that come up again and again, which of my own stories answers them, and the topics worth refreshing. The stories come from the [Dayjob section]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/' | relative_url }}#dayjob), [what my reviews say]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/feedback/' | relative_url }}) and my [🎓 certificates]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/certificates/' | relative_url }}). Places marked <span class="todo">like this</span> still need details only I know.

**Contents:** [How the interviews work](#rounds) · [How to answer](#star) · [My story bank](#stories) · ["Tell me about a challenge where you had to step in"](#step-in) · [Question bank](#questions) · [Topics to refresh](#topics) · [Questions to ask them](#ask) · [Checklist for the day](#checklist)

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

Six to eight well-prepared stories cover almost every behavioural question. These are mine, with the questions each one answers.

| # | Story | Answers questions about |
|---|---|---|
| 1 | **Acting on warnings, letting on-call sleep (Wayfair, 2023):** a low-urgency alert fired 58 times in one week. I looked at its real customer and business impact, talked to business intelligence, and wrote the RFC "Avoid and act on potential future incidents" (approved): warnings go to the team's representative during working hours, are acknowledged the next business day and resolved within three. | stepping in, burnout and team health, using data, influencing without authority, process improvement |
| 2 | **Monitoring as code in payments (Wayfair):** led the initiative to move monitors and dashboards into Terraform, built shared modules, grew to 40+ projects and 300+ monitors, trained the whole Fintech & Loyalty organisation on on-call standards. | leading an initiative, driving standards across teams, measurable results, operational excellence |
| 3 | **Security incidents (Wayfair):** handled several personally, from detection and mitigation to the post-mortem; security talk for engineers; AI-assisted security analyses of sensitive-data flows. | pressure, incidents, ownership, blameless post-mortems, risk |
| 4 | **Handover to the team in India (Wayfair, 2025):** after the layoff letters at the end of January, I stayed until the end of October so everything was handed over properly and nobody was left behind; played a key role in the handover, onboarded new colleagues, built knowledge tools on NotebookLM so the knowledge stays and the new team can find answers on its own. Training "Leading Through Change". | leading through change and reorganisations, knowledge transfer, distributed teams, uncertainty |
| 5 | **Moderating on the board (35services e.V., Verbund Offener Werkstätten):** brought a disagreement that turned into a power struggle – resigning used as a threat – back to the matter itself. | conflict between people, difficult conversations, stepping in, staying neutral |
| 6 | **Safety initiative at the lathe (35services e.V.):** risk assessment built with ideas from many members, generated checklists, mandatory induction, shared openly. | leading volunteers without authority, safety culture, turning many opinions into one result |
| 7 | **Payments SDK and sample app (Wayfair):** technical owner of the first multi-month initiative (PayPal on Android, later Klarna and Afterpay); a sample app with a stubbed backend so others could work without the full app. | technical leadership, architecture decisions, delivery, enabling others |
| 8 | **The 3D printing club at the KTG:** co-leading with Gregor, the children keep the cash book and look for sponsors, neurodivergent children with their own needs. | delegation, trust, coaching and growing people, inclusion, psychological safety |
| 9 | **Feedback I got and what I changed:** "too direct", "as much Falko as I can get in a day" → coaching in non-aggressive communication, "I" statements, leaving room for others first ([growth areas]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/feedback/' | relative_url }}#growth)). | weaknesses, receiving feedback, self-awareness, growth |
| 10 | <span class="todo">A story from my last management role: a person I helped grow, a performance problem, a hire</span> | the people questions where volunteer work is a weaker example |

## "Tell me about a challenge in the past where you had to step in as a manager"
{: #step-in}

**What they're testing:** that I notice problems early, take ownership instead of waiting, act in proportion (not as a hero who takes over everything), bring people along, and leave the team stronger afterwards. A good answer shows judgement about *when* to step in, and that I stepped back again.

**Structure:**

1. What was going wrong, and how did I notice? (signals, data, someone told me)
2. Why did I have to step in – why not let the team handle it?
3. What I did, in order: listen first, then decide, then explain why.
4. What changed, with a number.
5. How I handed it back, and what the team can now do without me.
6. What I learned, or would do differently.

**My strongest candidates:**

- **The noisy alert and on-call (story 1).** The best fit: data-driven, about the team's health, and with a lasting process change.
  - *Situation:* one low-urgency alert fired 58 times in a week; on-call people were woken up for warnings.
  - *Action:* looked at the real customer and business impact before deciding; discovered the same data fed business KPIs and brought business intelligence in; wrote an RFC instead of a quick fix, so the decision was shared and documented.
  - *Result:* the RFC was approved; warnings no longer page anyone at night, they go to the team's representative during working hours, at most one notification per SLO per day.
  - *Learning:* a noisy alert is a bug and a people problem. Measuring the impact first turned an emotional topic ("on-call is annoying") into a decision people could agree on.
  - *Be ready for:* "You weren't the manager – how did you get people to follow?" → by data, a written proposal and an open review, not by title.
- **The power struggle on the board (story 5).** Best for questions about conflict between people.
  - *Action:* talked to each person first; separated the threat from the matter; brought the discussion back to the issue itself, in "I" statements; followed up with a written summary.
  - *Result:* <span class="todo">how it ended – the decision taken, who stayed</span>
  - *Learning:* a threat like resigning is often a sign that someone doesn't feel heard; listening first takes the pressure out.
- **A story from my last management role (story 10).** If I have one, this is the most direct answer to "as a manager". <span class="todo">Situation, action, result, learning</span>

Whatever story I pick, I should say clearly when I was not the formal manager: "I wasn't the line manager, but nobody owned this, so I did."

## Question bank
{: #questions}

The questions that come up most often in EM interviews, grouped by topic. After each: what the interviewer is really looking for, and where my answer comes from.

### Getting to know me
{: #questions-intro}

- **"Tell me about yourself."** A 90-second story, not the CV: payments engineer at Wayfair who kept ending up in leadership work (monitoring as code, on-call standards, knowledge sharing, handover) → volunteer leadership on two NGO boards and in school clubs → now back into engineering management. End with why this role.
- **"Why engineering management (again)?"** Because what motivates me is the team's success, not my own code: clearing the way, making work visible, people growing. [Servant leadership]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/' | relative_url }}#dayjob).
- **"Why this company?"** <span class="todo">Product, mission, team, tech stack – researched before Tuesday</span>
- **"Why did you leave Wayfair, and what have you been doing since?"** Short, factual, no bitterness – and turn it into a story about ownership:
  > "Wayfair laid off everyone in Berlin: we got the letters at the end of January 2025, and our work was handed over until the end of October. I could have left earlier, but I stayed until the end, because I wanted everything to be handed over properly – I didn't want anyone to be left behind, neither my colleagues nor the team taking over. I also enjoyed the challenge: I went deep into knowledge sharing and built knowledge tools on Google's NotebookLM, so the new team could ask questions about our systems and documentation instead of depending on us. That made my documentation a lot better, too. Since then I've led the 3D printing clubs at schools, joined the board of the Verbund Offener Werkstätten and worked on client projects – leadership without a title – and now I want to bring that back into an engineering team."
  
  *Why it works:* the whole Berlin site was laid off, so it is not about my performance, staying nine months shows loyalty and ownership, and the knowledge tools show I make myself replaceable on purpose. *Be ready for:* "What exactly did you hand over, and how did you know it worked?" <span class="todo">a concrete example: a system, a question the new team answered on its own</span>
- **"Describe your management style."** Servant leader: work for the team, listen first, trust plus safety, close to the details without taking work away, celebrate success.
- **"What would your team say about you?"** Use real quotes from the [reviews]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/feedback/' | relative_url }}): knowledge sharing and bringing people together in every review – and honestly the growth areas.

### People and team
{: #questions-people}

- **"How do you run 1:1s?"** Weekly or every two weeks, 30 minutes, the engineer's agenda first; a mix of what's in the way, how they feel, career and feedback in both directions; notes that both can see; never cancel, move instead. See [1:1s](#topics-people).
- **"Tell me about a time you dealt with an underperformer."** They want: early, private, specific feedback; finding the cause first (skills, motivation, private situation, unclear expectations); a clear plan with dates; documentation; and fairness to the rest of the team. My self-assessment says I have no formal performance plans yet – be honest, describe how I'd do it and the closest real example. <span class="todo">closest example</span>
- **"How do you grow a high performer / help someone get promoted?"** Find out what they want, give them stretch work with visibility, sponsor them where they're not in the room, write down the evidence against the career ladder.
- **"Two engineers disagree strongly. What do you do?"** Talk to each first, then together; bring it back to the matter and the data; decide who decides (knowledge hierarchy); disagree and commit; follow up. Story 5.
- **"How do you build psychological safety?"** Admit my own mistakes first, blameless post-mortems, thank people for bad news, retros in changing formats, ask quiet people directly but privately.
- **"How do you hire?"** Clear role and scorecard first, structured interviews with the same questions for everyone, diverse panel, decide on evidence, a good candidate experience, onboarding plan before day one.
- **"How do you onboard new engineers?"** Start with my own habit, then the structure:
  > "I always document my own onboarding – every question I had, every step that wasn't written down – so the path is easier for the next person. At 35services I do the same: I write down what happened, after every onboarding. It's simple, but effective: the process grows with every person who goes through it, instead of being designed once at a desk. At Wayfair I onboarded colleagues around the world so they were productive in the payments SDK from day one. As a manager I add the structure around it: a buddy, a first small change shipped in the first week, a 30/60/90-day plan we agree on together – and every newcomer improves the onboarding documentation for the next one, because they see the gaps best."
  
  *Why it works:* it shows a habit, not a theory, and the same idea as the rest of my work – write it down, make the next time easier. *Be ready for:* "How do you know an onboarding went well?" → time to the first change in production, the newcomer's own feedback after 30 days, and how many questions the docs answered without me.
- **"How do you keep a remote or distributed team together?"** Clear agreements first, overlap hours, written decisions, good audio, regular in-person time, fun events. My [in-person / online setup]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/' | relative_url }}#dayjob) and the retro toolbox.
- **"How do you notice and prevent burnout?"** Watch on-call load, after-hours messages, sick days, mood in 1:1s; protect focus time; fix the cause (story 1).
- **"Have you ever had to let someone go?"** <span class="todo">yes/no – if no, describe how I'd do it: documented, fair, respectful, with HR</span>

### Feedback and self-reflection
{: #questions-feedback}

- **"Give an example of difficult feedback you gave."** SBI: situation, behaviour, impact – my "I" statements. Private, soon, specific, then listen.
- **"What's the most useful feedback you've received?"** "Too direct" and "as much Falko as I can get in a day" → coaching, "I" statements, leaving room for others (story 9).
- **"What's your biggest weakness?"** A real one with what I do about it: I can get into details and threads that aren't the most critical ones → todos sorted by urgency and importance, and asking "is this the most important thing right now?". Or: being too direct → see above.
- **"Tell me about a failure."** <span class="todo">a real failure with a learning – e.g. a pull request that did too many things at once, or a project I should have broken into smaller deliverables (both from the reviews)</span>

### Execution and delivery
{: #questions-delivery}

- **"How do you prioritise when everything is urgent?"** Impact and urgency (Eisenhower), the cost of delay, agree on it with product, make it visible, say clearly what won't happen.
- **"Tell me about a project that was late. What did you do?"** Tell stakeholders early, cut scope rather than quality, find the root cause, adjust planning next time. Feedback from my reviews: break big initiatives into independent end-to-end deliverables.
- **"How do you balance technical debt and features?"** A fixed share of capacity (e.g. 20 %), debt tied to business impact (incidents, slower delivery), the boy scout rule, track it visibly.
- **"How do you measure your team's performance?"** Team-level outcomes, not individual output: DORA metrics, SLOs, customer impact, team health. Never lines of code or story points per person. See [metrics](#topics-delivery).
- **"How do you estimate and plan?"** Rough sizes, ranges instead of single dates, re-plan with data, small increments. My self-assessment says: no sprints or estimates with a team yet – mention the client projects I planned and tracked.
- **"Walk me through how you handle a production incident."** Clear incident commander, communicate early, mitigate first and understand later, blameless post-mortem with owners and dates. Strong ground for me (stories 2 and 3).
- **"How do you say no to a stakeholder?"** "Not now" with a reason and an alternative; show the trade-off; escalate together if needed.

### Technical leadership
{: #questions-technical}

- **"How technical should an EM be?"** Technical enough to ask the right questions, judge risks and unblock people – not the person who writes the critical code. My "close to the details" without taking work away.
- **"Tell me about an architecture decision you were part of."** Payments SDK and the sample app (story 7); the shared modules for monitors (story 2).
- **"Design a system for …"** Possible in a design round: clarify requirements and scale first, then API, data, components, failure modes, monitoring, security. Talk out loud, name trade-offs. Refresh: [system design](#topics-technical).
- **"How do you introduce AI coding tools into a team?"** I led the agentic AI coding initiative at Wayfair: try, share what works, clear rules for review, security and transparency about AI-generated code, measure the effect.
- **"How do you make sure security isn't forgotten?"** Part of the definition of done, OWASP, threat modelling in design, least logging, follow sensitive data end to end (story 3).

### Stakeholders and organisation
{: #questions-stakeholders}

- **"How do you work with product managers?"** Partners, not customers: product owns the *what* and *why*, engineering the *how* and *when*; shared goals, regular sync, disagree in private.
- **"Tell me about a disagreement with your own manager."** Facts, in person, written summary, then disagree and commit – my long history of giving feedback to boards.
- **"How do you influence without authority?"** Data, written proposals, open review (RFC in story 1, monitoring standards across teams in story 2, 23 talks at the app technical review).
- **"How do you communicate upwards?"** No surprises: early heads-up on risks, regular short updates, decisions with the options I considered.

### Hypothetical scenarios
{: #questions-scenarios}

- **"What do you do in your first 90 days?"** First 30: listen – 1:1s with everyone, stakeholders, the code, incidents, metrics; change nothing big. Days 30–60: pick one or two quick wins the team asks for. Days 60–90: share what I learned and a plan, agreed with the team and my manager.
- **"Your team has missed its sprint goals three times in a row."** Look at the data before judging: scope creep, interruptions, unclear stories, dependencies, estimates? Ask the team in a retro. Fix the system, not the people.
- **"A senior engineer wants to rewrite a large system."** Take it seriously, ask for the problem behind it, an RFC with options, incremental migration instead of a big bang, a success metric.
- **"An engineer asks you for a raise."** Listen, be honest about the process and timing, collect evidence against the ladder, follow up with a date – never promise what I can't decide.
- **"Your best engineer wants to leave."** Find out why, stay a sponsor whatever they decide, make sure knowledge isn't in one head.

## Topics to refresh
{: #topics}

The knowledge areas EM interviews often assume, with short notes. The ✅ topics are strong ground for me; the others are worth an hour of reading before Tuesday.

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
- **Scrum and Kanban:** sprints vs. flow, WIP limits, what each ceremony is for.
- **Planning:** roadmaps, OKRs (objectives and key results), estimates as ranges, the cost of delay.
- **Technical debt:** making it visible, a fixed budget, tying it to business impact.
- **Decision records:** RFCs and architecture decision records (ADRs); RACI or DACI for who decides. ✅ RFCs, knowledge and competence hierarchies.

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

[← Back to the challenge „Wie kann man an vielen Schulen wirken?“ (Dayjob)]({{ '/challenges/wie-kann-man-an-vielen-schulen-wirken/' | relative_url }}#dayjob){: .back-link}
