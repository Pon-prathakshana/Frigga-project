import {test} from "node:test";
import assert from "node:assert/strict";
import {assessRisk} from "../utils/riskAssessment.js";

const evaluate = (jobDescription, fields = {}) => assessRisk({jobDescription, ...fields});
for (const [phrase, expected] of [
  ["Never share your OTP but send your net banking password.",35],
  ["Never send your internet banking password.",0],
  ["Reply with your SMS verification code.",35],
  ["Never reply with your SMS verification code.",0],
  ["Pay a regis\u200Btration fee.",35],
  ["Share your \uFF2F\uFF34\uFF30.",35],
  ["Never share your O\u200BTP.",0],
  ["We schedule a technical interview next week.",0],
]) test(phrase, () => {
  const result = evaluate(phrase);
  assert.equal(result.suspiciousContentScore, expected);
  if (expected) assert.ok(phrase.includes(result.warnings[0].matchedPhrase));
});
test("A recipient is not employer evidence", () => {
  const text = "Dear Rishapthi J.,\nCongratulations! You are selected for our Software Development Internship Program. Internship duration: three months. Please confirm your joining date.\nRegards,\nHR Team";
  assert.equal(evaluate(text,{companyName:"Rishapthi"}).transparencyPenalty,35);
  assert.equal(evaluate(text,{companyName:"Northwind"}).transparencyPenalty,20);
});
test("Distinguish a hiring imitation from a true subdomain and an unrelated agency", () => {
  const check = domain => evaluate("Please confirm availability.",{companyWebsite:"northwind.example", recruiterEmail:"hr@"+domain}).suspiciousContentScore;
  assert.equal(check("northwind-hiring.example"),35);
  assert.equal(check("jobs.northwind.example"),0);
  assert.equal(check("otheragency.example"),20);
});
