import readline from "node:readline/promises";

import { END, MemorySaver, StateGraph } from "@langchain/langgraph";
import { StateAnnotation } from "./state";
import { model } from "./model";
import { getOffers, kbRetrieverTool } from "./tools";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { AIMessage } from "@langchain/core/messages";

const COMPANY_NAME = "EduCode";
const COMPANY_DESC =
  "an ed-tech company that helps software developers excel in their careers through practical web development and generative AI courses";

const marketingtools = [getOffers];

const learningTools = [kbRetrieverTool];

const marketingToolNode = new ToolNode(marketingtools);
const learningToolNode = new ToolNode(learningTools);

async function frontDeskSupport(state: typeof StateAnnotation.State) {
  // Logic for frontdesksupport
  const SYSTEM_PROMPT = `You are a frontline support staff for ${COMPANY_NAME}, ${COMPANY_DESC}.
    Be concise in your responses.
    You can chat with the students and help them with basic questions, but if the student is having marketing or learning support query, do not try to answer the question directly or gather information.
    Instead, immediately transfer the query to the marketing team(promo codes, discounts, offers and special campaigns) or learning support team(courses, syllabus coverage, learning paths and study strategies) by asking the user to hold for a moment.
    Otherwise, just rrespond conversationally.
    `;

  const supportResponse = await model.invoke([
    { role: "system", content: SYSTEM_PROMPT },
    ...state.messages,
  ]);

  const CATEGORIZATION_SYSTEM_PROMPT = `You are an expert customer support routing system. Your job is to detect whether the customer support representative is routing a user to a marketing team or learning support team or if it is just reponding conversationally.`;

  const CATEGORIZATION_USER_PROMPT = `The previous conversation is an interaction between a customer support representative and a user. Extract whether the representative is routing the user to a marketing team or learning support team, or whether they are just responding conversationally.
    Respond with a JSON object containing a single key "nextRepresentative" with one of the following possible values:
    - If they want to route user to marketing team, respond with "MARKETING".
    - If they want to route user to learning support team, respond with "LEARNING".
    - Otherwise, respond only with the word "RESPOND".`;

  const categorisationResponse = await model.invoke(
    [
      { role: "system", content: CATEGORIZATION_SYSTEM_PROMPT },
      ...state.messages,
      supportResponse,
      { role: "human", content: CATEGORIZATION_USER_PROMPT },
    ],
    {
      response_format: {
        type: "json_object",
      },
    },
  );

  const categorizationOutput = JSON.parse(
    categorisationResponse.content as string,
  );
  return {
    messages: [supportResponse],
    nextRepresentative: categorizationOutput.nextRepresentative,
  };
}

async function marketingSupport(state: typeof StateAnnotation.State) {
  // Logic for marketing support
  const llmWithTools = model.bindTools(marketingtools);

  const SYSTEM_PROMPT = `You are a part of Marketing Team at ${COMPANY_NAME}, ${COMPANY_DESC}. You specialize in handling questions about promo codes, discounts, offers and special campaigns.
  Answe clearly, concisely and in a friendly manner. For queries outside promotions(course content, learning) politely redirect the student to the correct team.
  Important: answer only using given context, else say - I don't have enough information about it.`;

  const trimmedMessageHistory = state.messages;

  if (trimmedMessageHistory.at(-1)?.type === "ai") {
    // removing Please waite we transfer your request to Marketing / Learning
    //  support message - from AI which we got initially in the frontDeskSupport
    trimmedMessageHistory.slice(0, -1);
  }

  const marketingResponse = await llmWithTools.invoke([
    {
      role: "system",
      content: SYSTEM_PROMPT,
    },
    ...trimmedMessageHistory,
  ]);

  return {
    messages: [marketingResponse],
  };
}

async function learningSupport(state: typeof StateAnnotation.State) {
  const llmWithTools = model.bindTools(learningTools);

  // Logic for learning support
  const SYSTEM_PROMPT = `You are part of the Learning Support team at ${COMPANY_NAME}, ${COMPANY_DESC}.
  You assist students with questions about available courses, syllabus coverage, learning paths and study strategies. 
  Keep your answer concise, clear and supportive. Strictly use information from retrived context for answering queries. If the query is about learning issues, politely redirect the student to the respective team.
  Important: Call retrieve_learning_knowledge_base max 3 times if tool result is not relevant to original query.`;

  const trimmedMessageHistory = state.messages;

  if (trimmedMessageHistory.at(-1)?.type === "ai") {
    // removing Please waite we transfer your request to Marketing / Learning
    //  support message - from AI which we got initially in the frontDeskSupport
    trimmedMessageHistory.slice(0, -1);
  }

  const learningResponse = await llmWithTools.invoke([
    {
      role: "system",
      content: SYSTEM_PROMPT,
    },
    ...trimmedMessageHistory,
  ]);

  return { messages: [learningResponse] };
}

function whoIsnext(state: typeof StateAnnotation.State) {
  if (state.nextRepresentative.includes("MARKETING")) {
    return "marketingSupport";
  } else if (state.nextRepresentative.includes("LEARNING")) {
    return "learningSupport";
  } else if (state.nextRepresentative.includes("RESPOND")) {
    return "__end__";
  } else {
    return "__end__";
  }
}

async function isMarketingToolCall(state: typeof StateAnnotation.State) {
  const lastMessage = state.messages[state.messages.length - 1] as AIMessage;

  if (lastMessage.tool_calls?.length) {
    return "marketingTools";
  }
  return "__end__";
}

async function isLearningToolCall(state: typeof StateAnnotation.State) {
  const lastMessage = state.messages[state.messages.length - 1] as AIMessage;

  if (lastMessage.tool_calls?.length) {
    return "learningTools";
  }
  return "__end__";
}

const graph = new StateGraph(StateAnnotation)
  .addNode("frontDeskSupport", frontDeskSupport)
  .addNode("marketingSupport", marketingSupport)
  .addNode("learningSupport", learningSupport)
  .addNode("marketingTools", marketingToolNode)
  .addNode("learningTools", learningToolNode)
  .addEdge("__start__", "frontDeskSupport")
  .addEdge("learningSupport", "__end__")
  .addEdge("marketingTools", "marketingSupport")
  .addEdge("learningTools", "learningSupport")
  .addConditionalEdges("frontDeskSupport", whoIsnext, {
    marketingSupport: "marketingSupport",
    learningSupport: "learningSupport",
    __end__: "__end__",
  })
  .addConditionalEdges("marketingSupport", isMarketingToolCall, {
    marketingTools: "marketingTools",
    __end__: END,
  })
  .addConditionalEdges("learningSupport", isLearningToolCall, {
    learningTools: "learningTools",
    __end__: END,
  });

const app = graph.compile({ checkpointer: new MemorySaver() });

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log("Assisstant: Hi, how may I help you?");

  while (true) {
    const question = await rl.question("You: ");

    if (
      question.toLowerCase() === "bye" ||
      question.toLowerCase() === "quit" ||
      question.toLowerCase() === "exit"
    ) {
      console.log("Assissstant: Ok bye!");
      break;
    }

    const result = await app.invoke(
      {
        messages: [
          {
            role: "human",
            content: question,
          },
        ],
      },
      {
        configurable: { thread_id: "1" },
      },
    );

    console.log(
      "Assisstant: ",
      result.messages[result.messages.length - 1]?.content,
    );
  }

  rl.close();
}

main();
