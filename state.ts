import { Annotation, MessagesAnnotation } from "@langchain/langgraph";

// our custom state
export const StateAnnotation = Annotation.Root({
    ...MessagesAnnotation.spec, // MessagesAnnotation - message history (state)
    nextRepresentative: Annotation<string>,
})