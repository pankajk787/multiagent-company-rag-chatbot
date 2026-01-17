import { tool } from "@langchain/core/tools";
import { vectorStore } from "./vectorStore";

export const getOffers = tool(() => {
    return JSON.stringify([
        { code: "LAUNCH", discount_percent: 30 },
        { code: "FIRST20", discount_percent: 20 },
        { code: "SAVE10", discount_percent: 10 }
    ])
}, {
    name: 'offers_query_tool',
    description: "Call this tool to get the available discounts and offers.",
})


export const kbRetrieverTool = tool(async (query: string) => {
    const retriever = vectorStore.asRetriever();
    const docs = await retriever.invoke(query);
    return docs.map(doc => doc.pageContent).join('\n\n');
}, {
    name: "retrieve_learning_knowledge_base",
    description: "Call this tool to get information about syllabus, courses, FAQs, career doubts."
})