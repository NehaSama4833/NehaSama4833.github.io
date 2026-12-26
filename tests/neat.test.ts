import { test } from 'node:test';
import assert from 'node:assert/strict';
import { letterBody } from '../src/letter.ts';
import { neat } from '../src/neat.ts';

// Written before neat.ts: what people really type, and the email it should become.
const WANT: [reason: string, message: string, email: string][] = [
  ['Speaking invite', 'bro can u come to our clg event on 27 dec its a hackathon we need a judge pls reply asap', "Could you come to our college event on 27 Dec? It's a hackathon. We need a judge. Please reply as soon as you can."],
  ['Hiring an intern', 'hey nyx tell neha we r hiring interns for ml infra 6 months from june 2027 bangalore stipend 50k she can apply if intrested', "We are hiring interns for ML infra, 6 months from June 2027, in Bangalore. The stipend is 50k. You can apply if you're interested."],
  ['Research collab', 'hi mam i saw ur project plumbline its so cool i am also working on llm benchmarks can we collab', "I saw your project plumbline. It's so cool. I am also working on LLM benchmarks. Could we collaborate?"],
  ['Speaking invite', 'we r organising a techfest at mit pune on 5 jan and want her as speaker topic mlops will give travel money', "We are organising a techfest at MIT Pune on 5 Jan and want you as a speaker. The topic is MLOps. We will give travel money. Would you be up for it?"],
  ['Something else', 'ur work on flowguard is gr8 wanna interview u for our podcast next week. is that ok?', "Your work on flowguard is great. I'd like to interview you for our podcast next week. Is that OK?"],
  ['Hiring an intern', 'hello i am recruiter from zomato. we have opening for platform engineer intern. send ur resume to riya@zomato.com', 'I am a recruiter from Zomato. We have an opening for a platform engineer intern. Could you send your resume to riya@zomato.com?'],
  ['Something else', 'u free on friday? need help with k8s', 'Are you free on Friday? I need help with k8s.'],
  ['Speaking invite', 'DEAR MAM WE WANT TO INVITE YOU FOR OUR ANNUAL FEST ON 12TH FEB 2027', "We'd like to invite you for our annual fest on 12th Feb 2027. Would you be up for it?"],
  ['Just saying hi', 'yo loved ur talk at awkum it was soooo good just wanted to say thanks', 'I loved your talk at AWKUM. It was so good. I just wanted to say thanks.'],
  ['Just saying hi', 'just wanted to say ur website is super cool lol nyx is so cute', 'I just wanted to say your website is super cool. Nyx is so cute.'],
  ['Hiring an intern', 'ml infra intern, 6 months from june 2027, bangalore, 50k', "I'm writing about an internship. Here's the role: ML infra intern, 6 months from June 2027, Bangalore, 50k. Would you be interested?"],
  ['Hiring an intern', 'interested in working with us? its a seed stage startup in hyderabad, llm inference, paid', "Are you interested in working with us? It's a seed stage startup in Hyderabad, LLM inference, paid."],
  ['Something else', 'i wanted to ask are you available tmrw at 5pm for a call', 'I wanted to ask if you are available tomorrow at 5pm for a call.'],
  ['Research collab', 'looking for someone to co author a paper on canary rollouts deadline 15 march dont need prior experiance', "I'm looking for someone to co author a paper on canary rollouts. The deadline is 15 March. I don't need prior experience. Would you like to work on it together?"],
  ['Something else', 'your plumbline repo has a bug in clients.py line 42 it crashes when rate is 0 pls fix', 'Your plumbline repo has a bug in clients.py line 42. It crashes when rate is 0. Could you fix it?'],
  ['Something else', 'i dont think ur claim about 91% is right', "I don't think your claim about 91% is right."],
  ['Hiring an intern', 'we need intern asap can join from jan itself?', "We need an intern as soon as possible. Could you join from Jan itself?"],
  ['Speaking invite', 'can u speak at our college on 14 feb topic anything u like audience is first years', "Could you speak at our college on 14 Feb? The topic is anything you like. The audience is first years."],
  ['Something else', 'if u are free can we meet at blue tokai baner sunday 11am', "If you are free, could we meet at blue tokai baner Sunday 11am?"],
  ['Something else', 'not interested in internship just want feedback on my resume', "I'm not interested in an internship. I just want feedback on my resume."],
  ['Something else', 'there is typo on ur research page it says recieve', "There is a typo on your research page. It says recieve."],
  ['Speaking invite', 'sorry we have to cancel the session on 5th because of exams', "Sorry we have to cancel the session on 5th because of exams."],
  ['Something else', 'its urgent call me', "It's urgent. Could you call me?"],
  ['Something else', 'heard u r leaving the club is it true', "I heard you are leaving the club. Is it true?"],
];
test('clumsy messages become the email they meant', () => { for (const [reason, message, email] of WANT) assert.equal(neat([message], reason), email, message); });

test('two messages in a row become one email', () => {
  assert.equal(neat(['we r hosting a workshop on ai safety in pune', '10 feb 2027, 200 students'], 'Speaking invite'), "We are hosting a workshop on AI safety in Pune. Here are the details: 10 Feb 2027, 200 students. Would you be up for it?");
});

test('a link never swallows the word after it', () => {
  assert.equal(neat(['fill this form https://forms.example.com/a?b=1 so i can plan'], 'Something else'), 'Could you fill in this form https://forms.example.com/a?b=1 so I can plan?');
  for (const w of ['so', 'ok', 'well', 'hey', 'yeah', 'lol', 'haha']) assert.match(neat([`the form is https://x.io/a?b=1 ${w} 9pm works`], 'Something else'), /https:\/\/x\.io\/a\?b=1[ .,]/, w);
});

test('symbols survive', () => {
  assert.equal(neat(['we have a role & it is "remote" at 100% pay'], 'Hiring an intern'), 'We have a role & it is "remote" at 100% pay. Would you be interested?');
  assert.equal(neat(['role: 100% "remote" & paid <b>x</b>'], 'Something else'), 'Role: 100% "remote" & paid <b>x</b>.');
  assert.match(neat(['I pay $500/month + travel; is that ok?'], 'Something else'), /\$500\/month \+ travel; is that ok\?/);
});

test('details stay where they were typed', () => {
  assert.equal(neat(['ML internship from June, stipend 30k'], 'Hiring an intern'), "Here's the role: ML internship from June. The stipend is 30k. Would you be interested?");
});

test('a message that is already good stays exactly as it is', () => {
  for (const m of ["We're building a small eval tool and would love your feedback. Are you free for 20 minutes next week?", 'I loved your talk! It made me start my own blog.', 'We are hosting a hackathon in Pune and need a judge. Would you be interested?', 'I read your notes on retry storms. How did you pick the budget?']) assert.equal(neat([m], 'Something else'), letterBody(m));
});

// More messages. For these the rules matter: nothing gets lost, nothing gets invented, a no stays a no.
const MORE = ['need ur resume asap for sde intern role at flipkart ctc 12lpa', 'hii neha im ananya from coep, we hv a women in tech panel on 8 march 2027 wud u join?', 'can u review my pr its only 200 lines', 'we cant pay but u will get certificate n lunch', 'is she ok with night shifts? 9pm to 5am ist',
  'plz dont share this but we r shutting down the program in april', 'i have doubt in batchsim why static is worst', 'We loved ur blog The LLM Call Is the Easy Part!!! can we repost it on our site https://devnotes.example.com ??', 'call me on 9000000000 after 6 pm', 'u should not use picklescan alone right',
  'hi neha i m doing phd at iisc on ml systems and i read ur study sukima and i think ur numbers for 2 workers x 2 threads look off can we talk', 'my prof wants to know if u can give guest lecture its for 3rd yr students 60 ppl', 'intern needed. python. remote. 3 months. no stipend. start 1 may', 'hey so basically we r a small team of 4 and we r building an llm gateway and we need someone who knows about retries and hedging and ur faultline project is exactly that',
  'Sorry for the late reply, i was sick. can we move the call to thursday 4pm?', 'reply fast', 'thank u so much for ur help yesterday', 'i dont think ur claim about 91% is right', 'she never replied to my last mail', 'whats ur rate for a 2 hr workshop', 'open source prog gsoc style mentors needed 12 weeks from 1 june no prior exp needed', 'mam i am 2nd yr student how to start mlops pls guide', 'are u open to relocating to berlin? visa sponserd', 'our budget is 15000 rs not more', 'if intrested fill this form https://forms.example.com/x1Y2z by 30 jan', 'my name is not on the list n i registered on 3 dec', 'Would love to have you at DevFest. Its on 14/02/2027. No fees.', 'ping me @riya_k on telegram', 'kal aa sakti ho kya college fest ke liye', 'नमस्ते नेहा, हम आपको बुलाना चाहते हैं',
  // two more batches she had never seen, the second with some that are fine already
  'hello neha we are startup in pune building ai agents looking for backend intern who knows python and aws 3 months 25k per month are u available from may', 'hey saw ur portfolio its insane. we have 2 openings one is mlops one is backend. which one do u prefer', 'we need intern asap can join from jan itself?', 'can u speak at our college on 14 feb topic anything u like audience is first years', 'hi nyx ask her if she can do a workshop on kubernetes for our gdg on saturday we wil arrange travel n food', 'we want neha as a judge for our hackathon. 48 hrs. 200 teams. 5-6 april. no payment but free swag lol', 'i read osen and i have a idea to extend it to code datasets would u want to work together i can do the experiments', 'hii ur site is so cool how did u make the robot', 'there is typo on ur research page it says recieve', 'i got error when i run plumbline on windows. it says uvloop not supported. what to do', 'can i use ur fuuin scanner in my company its MIT license right', 'plz remove my name from ur readme i never gave permission', 'not interested in internship just want feedback on my resume', 'if u are free can we meet at blue tokai baner sunday 11am', 'i will not be able to pay you but i can write a recommendation letter', 'hey can you tell neha that her pull request looks good but she should add tests', 'hiring for summer. role is mlops engineer intern, gurgaon, wfo 5 days. ctc 30k pm. apply before 10 jan', 'we liked ur nyx project and want to offer u a trial task its paid 5k for 2 days ok?', 'My company is looking for someone who understands LLM serving. I saw plumbline and I think you would be a great fit.', 'r u ok with bond of 1 yr? stipend will be 20k then 6 lpa', 'it would be nice if u come as a guest to our school annual day 12 jan', 'can u pls send ur topics for the talk and also ur photo and bio by monday', 'sorry we have to cancel the session on 5th because of exams, will tell new date soon', 'do u hv the raw logs for mekiki i want to check the calibration part', 'ur talk helped me choose my final yr project thanks a lot', 'happy new year!! keep building', 'hey can we get on a call? i have few questions about how you set up the nightly pipeline', 'my friend and i are making a study group for aws cp exam, u want in?', 'i think there is a mistake in the driftbench chart, 74% should be 47%?', 'whats the best way to learn kubernetes', 'pls accept my linkedin request its rohit from fy btech', 'the pdf is not opening on my phone', 'we met at devfest last month, u said u will share the slides', 'is it possible to get a letter of recommendation from u for the aws program', 'i lost ur number can u email me at a.b+test@mail.co.in', 'when is ur next event n how can i register', 'its urgent call me', 'heard u r leaving the club is it true', 'I\'d love to feature you in our newsletter. It goes out to about 4,000 students. Let me know what you think!', 'we r not looking for free work, we will pay fairly'];
const all = [...WANT.map(([, m]) => m), ...MORE];

// numbers, addresses, handles and file names: whatever they typed has to be in the email, letter by letter
const facts = (t: string): string[] => [...t.matchAll(/https?:\/\/[^\s?]+|[\w.]+@[\w.]+\w|@\w+|\b\w+\.py\b|\b\d[\d/.:%]*\w*%?/g)].map((m) => m[0].replace(/[.,!?]+$/, '').toLowerCase());
test('no number, address, link or handle is ever lost or made up', () => {
  for (const m of all) { const mail = neat([m], 'Something else'); assert.deepEqual(facts(mail).sort(), facts(m).sort(), `${m}\n=> ${mail}`); }
});

const no = (t: string): number => (t.toLowerCase().match(/\b(?:not|no|never|cannot|without)\b|n't\b|\b(?:dont|cant|wont|didnt|doesnt|isnt|arent|havent|hasnt|couldnt|wouldnt|shouldnt)\b/g) ?? []).length;
test('a no stays a no', () => { for (const m of all) assert.equal(no(neat([m], 'Something else')), no(m), `${m}\n=> ${neat([m], 'Something else')}`); });

test('nothing left of the typing, and every sentence is one', () => {
  for (const m of all.filter((t) => !/kal aa|नमस्ते/.test(t))) {
    const mail = neat([m], 'Something else');
    assert.ok(!/(?<![\w@/.])(?:u|ur|r|pls|plz|hv|wud|tmrw|clg|ppl|bro|lol|mam|asap|gr8|wanna|im|dont|cant|n|yr|hr)(?![\w@/.])/i.test(mail.replace(/https?:\S+/g, '')), `${m}\n=> ${mail}`);
    for (const s of mail.split(/(?<=[.?!])\s+/)) assert.match(s, /^["'(]?[\p{Lu}\d@h]/u, `${m}\n=> ${mail}`);
    assert.match(mail, /[.?!]$/); assert.ok(!/([.?!,])\1| [.,?!]|\bplease\b.*\bplease\b.*[.?!].*\bplease\b/i.test(mail.replace(/https?:\S+/g, '')), mail);
  }
});

test('another language is left alone', () => { for (const m of MORE.filter((t) => /kal aa|नमस्ते/.test(t))) assert.equal(neat([m], 'Something else'), letterBody(m)); });
test('nothing to say gives nothing', () => { assert.equal(neat(['write an email'], 'Something else'), ''); assert.equal(neat([], 'x'), ''); });

test('a whole job ad or a list is left as it is', () => {
  const ad = 'We are hiring an MLOps intern. '.repeat(30).trim(), list = 'The role:\n- python\n- kubernetes';
  for (const m of [ad, list]) assert.ok(neat([m], 'Hiring an intern').includes(letterBody(m)), m.slice(0, 40));
});
