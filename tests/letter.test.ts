import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IDEAS, addTo, asksWhy, isLetterRequest, isQuestion, letter, letterBody, readName, readReason, saysNothing, wantsIdeas, wantsNoName } from '../src/letter.ts';

// What someone really typed when Nyx asked for their name. She answered "Nice to meet you, draft a letter to...".
const REAL = 'draft a letter to ask neha if she will be interested at an event on 27th dec';

test('a request is not a name', () => {
  for (const t of [REAL, 'hello', 'Hi!', 'i want to hire her', "I'm interested in hiring her", 'what is this', 'hire me', 'no', 'interested in hiring', 'event at mumbai', 'ask her about kubernetes', '???', 'write an email', 'can you help me', 'hello there, i want to talk', 'nothing', 'we are looking for a speaker', 'my name', 'good morning', 'ok', 'what?', 'the event is in pune', 'hi neha'])
    assert.equal(readName(t), null, t);
});

test('names are recognised however people give them', () => {
  const cases: [string, string, string?][] = [['Riya', 'Riya'], ['riya sharma', 'Riya Sharma'], ["I'm Rahul", 'Rahul'], ['my name is priya nair', 'Priya Nair'], ['hi, i am sam!', 'Sam'], ['this is Dr. A. P. J. Rao', 'Dr. A. P. J. Rao'], ['priya here', 'Priya'],
    ['Will', 'Will'], ['Will Smith', 'Will Smith'], ['An Nguyen', 'An Nguyen'], ["O'Brien", "O'Brien"], ['José', 'José'], ['नेहा', 'नेहा'], ['RIYA', 'Riya'], ['r2d2', 'R2d2'], ['Riya 👋', 'Riya'],
    ['Rahul from Acme', 'Rahul', 'Acme'], ['sam, hiring manager at Acme', 'Sam', 'hiring manager at Acme'], ['Meera (IIT Bombay)', 'Meera', 'IIT Bombay'],
    ['Dr. Meera Iyer, IIT Bombay', 'Dr. Meera Iyer', 'IIT Bombay'], ['rahul verma here from infosys', 'Rahul Verma', 'Infosys'], ['its me aditya', 'Aditya'], ['Rohan & Priya', 'Rohan & Priya'], ['john.smith99@acme.com', 'John Smith'], ['neha', 'Neha']];
  for (const [t, name, org = ''] of cases) assert.deepEqual(readName(t), { name, org, rest: '' }, t);
});

test('a name and a message in one go', () => {
  assert.deepEqual(readName("I'm Riya and I want to invite her to our fest"), { name: 'Riya', org: '', rest: 'I want to invite her to our fest' });
  assert.deepEqual(readName('riya, i want to hire her'), { name: 'Riya', org: '', rest: 'i want to hire her' });
  assert.deepEqual(readName('Riya from Acme, we need a speaker'), { name: 'Riya', org: 'Acme', rest: 'we need a speaker' });
});

test('requests become something you would write to her', () => {
  const cases: [string, string][] = [
    [REAL, 'I wanted to ask if you will be interested at an event on 27th Dec.'],
    ['tell her i loved the plumbline project', 'I loved the plumbline project.'],
    ["write to neha and ask if she's free on monday", "I wanted to ask if you're free on Monday."],
    ['ask neha about her kubernetes work', 'I wanted to ask you about your Kubernetes work.'],
    ['please ask her to judge our hackathon', "I'd like to ask you to judge our hackathon."],
    ['invite her to our tech fest on 5 jan', "I'd like to invite you to our tech fest on 5 Jan."],
    ['write an email inviting neha to speak at our college', "I'd like to invite you to speak at our college."],
    ['draft an email about an internship in may', "I'm writing about an internship in May."],
    ['send her a message saying thank you for the session', 'Thank you for the session.'],
    ['i want to hire her for our startup', 'I want to hire you for our startup.'],
    ['is she available in june', 'Are you available in June?'],
    ['does neha want to join us', 'Do you want to join us?'],
    ['let her know that the event moved to friday', 'I wanted to tell you that the event moved to Friday.'],
    ['draft a formal letter inviting neha sharma as chief guest for our tech fest on 27th dec', "I'd like to invite you as chief guest for our tech fest on 27th Dec."],
    ['We loved her talk and want her back', 'We loved your talk and want you back.'],
    ['could you let her know we have an opening in our ml team?', 'We have an opening in our ML team.'],
    ['send this to neha: the event starts at 10', 'The event starts at 10.'],
    ['i need a letter for my college event', "I'm writing about my college event."],
    ['please forward my resume to her', "I'd like to share my resume with you."],
    ['say hi to neha', 'Hi.'],
  ];
  for (const [t, want] of cases) assert.equal(letterBody(t), want, t);
});

test('a normal message stays the way it was written', () => {
  assert.equal(letterBody('We are hosting a hackathon in Pune and need a judge.'), 'We are hosting a hackathon in Pune and need a judge.');
  assert.equal(letterBody('hi neha, loved your talk!'), 'Loved your talk!');
  assert.equal(letterBody('my sister loved your talk, she wants to meet you'), 'My sister loved your talk, she wants to meet you.');
  assert.equal(letterBody('Send me your rates and I will share the brief'), 'Send me your rates and I will share the brief.');
  assert.equal(letterBody('write an email'), '');
  assert.equal(letterBody('write something nice'), '');
});

test('the finished letter', () => {
  assert.deepEqual(letter('Speaking invite', 'Riya', '', [REAL]), { subject: 'Speaking invite from Riya', text: "Hi Neha,\n\nI'd like to invite you to speak. I wanted to ask if you will be interested at an event on 27th Dec.\n\nBest,\nRiya" });
  assert.equal(letter('Hiring an intern', 'Sam', 'Acme', ['we have an ML internship from june']).text, 'Hi Neha,\n\nWe have an ML internship from June.\n\nBest,\nSam\nAcme');
  assert.match(letter('Just saying hi', '', '', ['love the robot']).text, /^Hi Neha,\n\nLove the robot\.\n\nBest,\n\[your name\]$/);
  assert.equal(addTo('Hi Neha,\n\nOne.\n\nBest,\nRiya', 'it is in pune'), 'Hi Neha,\n\nOne.\n\nIt is in Pune.\n\nBest,\nRiya');
});

test('she works out what it is about', () => {
  assert.equal(readReason(REAL), 'Speaking invite');
  assert.equal(readReason('we have an opening for an intern'), 'Hiring an intern');
  assert.equal(readReason('want to write a paper together'), 'Research collab');
  assert.equal(readReason('hii!'), 'Just saying hi');
  assert.equal(readReason('your site is cool'), '');
  assert.ok(wantsNoName("no thanks") && wantsNoName('anonymous') && !wantsNoName('Noah'));
  assert.ok(asksWhy('why do you need my name?') && saysNothing('ok') && saysNothing('9876543210') && !saysNothing('hire me') && !saysNothing(REAL));
  assert.ok(isLetterRequest(REAL) && isLetterRequest('can you ask her if she is free next week') && !isLetterRequest('what is her cgpa') && !isLetterRequest('write an email'));
  for (const ad of ['We are hiring! Send your resume and a letter. Skills: Python', 'ML Intern at Acme. Python and AWS. Write a cover letter and email it to us.', `Intern wanted. ${'We build things. '.repeat(20)} Write an email to our team`]) assert.equal(isLetterRequest(ad), false, ad);
});

test('"I want to invite her" keeps its verb', () => {
  const cases: [string, string][] = [["I'd like to invite her to speak at our event", "I'd like to invite you to speak at our event."], ['i want to invite neha to our fest', 'I want to invite you to our fest.'], ["i'd like to email her about a job", "I'd like to email you about a job."],
    ['i want to mail her my resume', 'I want to mail you my resume.'], ['i want an invitation letter for our tech fest', "I'm writing about our tech fest."], ["i'd like to message her", '']];
  for (const [t, want] of cases) assert.equal(letterBody(t), want, t);
});

// Neha asked her "What should I tell her?" on her own phone, and got a letter that said "What should I tell you?"
test('asking for ideas is not the message', () => {
  for (const t of ['What should I tell her?', 'what do i even say', 'any ideas?', 'idk', 'i dont know what to write', 'help me', 'suggest something', 'Give me an idea', 'hmm not sure', 'what else can i ask', 'how do i start']) assert.ok(wantsIdeas(t), t);
  for (const t of ['I have an idea for your project', 'not sure if she is free', 'We have some ideas for a study', 'I loved your talk', 'tell her we are hiring', 'i know what to do with drift detectors']) assert.ok(!wantsIdeas(t), t);
  for (const list of Object.values(IDEAS)) for (const idea of list) { assert.ok(!wantsIdeas(idea), idea); assert.doesNotMatch(letterBody(idea), /\b(she|her)\b/i, idea); assert.ok(letterBody(idea).split(' ').length > 4, idea); }
});

test('a question she may know the answer to is not a request for a letter', () => {
  for (const t of ['is she free in june?', 'what is her cgpa', 'who are you', 'does she know kubernetes', 'where does she study?']) assert.ok(isQuestion(t), t);
  for (const t of ['can you tell her we are hiring', 'ask her if she is free', 'We want to hire her', 'will you write to her for me', 'I loved the site']) assert.ok(!isQuestion(t), t);
});
