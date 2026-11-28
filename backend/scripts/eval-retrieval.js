// Measures how well document search finds the right section for typical questions.
// Usage (from backend/, after npm run rag:ingest): npm run rag:eval
//
// hit@1 = the expected section is the top result
// hit@k = the expected section is among the k results sent to the AI model
import pool from "../src/config/database.js";
import { searchDocuments } from "../src/services/rag.service.js";

const TOP_K = Number(process.env.RAG_TOP_K || 4);

// Questions phrased the way employees ask, deliberately not copying the document wording.
const cases = [
    { question: "How many unused holiday days can I take into next year?", document: "leave-policy", section: "Carrying over annual leave" },
    { question: "Do I need a doctor's note if I'm off sick for four days?", document: "leave-policy", section: "Sick leave" },
    { question: "How long is maternity leave?", document: "leave-policy", section: "Parental leave" },
    { question: "Can I work from Spain for two weeks?", document: "remote-work-policy", section: "Working from abroad" },
    { question: "How many days a week can I work from home?", document: "remote-work-policy", section: "Hybrid working pattern" },
    { question: "Will the company pay for my desk chair at home?", document: "remote-work-policy", section: "Home office setup" },
    { question: "How much does the company add to my pension?", document: "benefits-guide", section: "Pension" },
    { question: "Is there money for training courses?", document: "benefits-guide", section: "Learning and development budget" },
    { question: "Can I get my gym membership paid?", document: "benefits-guide", section: "Wellbeing allowance" },
    { question: "Who needs to sign off a $1,200 expense?", document: "expense-policy", section: "Approval limits" },
    { question: "What is the hotel budget for a trip abroad?", document: "expense-policy", section: "Travel" },
    { question: "How long is probation?", document: "onboarding-guide", section: "Probation period" },
    { question: "When do pay rises start?", document: "performance-review", section: "Salary review" },
    { question: "I disagree with my performance rating, what can I do?", document: "performance-review", section: "Appeals" }
];

let hitsAt1 = 0;
let hitsAtK = 0;

try {
    for (const { question, document, section } of cases) {
        const results = await searchDocuments(question, TOP_K);

        const rank = results.findIndex(
            result => result.documentId === document && result.section === section
        ) + 1;

        if (rank === 1) hitsAt1++;
        if (rank >= 1) hitsAtK++;

        const top = results[0];
        console.log(
            `${rank === 1 ? "✓" : rank ? "~" : "✗"} ${rank ? `#${rank}` : "--"}  ${question}` +
            (rank === 1 ? "" : `\n      top: ${top.title} › ${top.section} (${top.score})`)
        );
    }

    console.log(`\nhit@1: ${hitsAt1}/${cases.length}   hit@${TOP_K}: ${hitsAtK}/${cases.length}`);

    if (hitsAtK < cases.length) process.exitCode = 1;

} catch (error) {
    console.error(`Evaluation failed: ${error.message}`);
    process.exitCode = 1;
} finally {
    await pool.end();
}
