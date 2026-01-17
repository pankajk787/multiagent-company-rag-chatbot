import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
// import { OpenAIEmbeddings } from "@langchain/openai";
import { PineconeStore } from "@langchain/pinecone";
import { Pinecone as PineconeClient } from "@pinecone-database/pinecone";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

// const embeddings = new OpenAIEmbeddings({
//   model: "text-embedding-3-small",
//   apiKey: process.env.OPENAI_API_KEY, // If not proveded it will read from .env (same name)
// });

const embeddings = new GoogleGenerativeAIEmbeddings({
  apiKey: process.env.GEMINI_API_KEY,
  model: "text-embedding-004",
});
const pinecone = new PineconeClient({
  apiKey: process.env.PINECONE_API_KEY!,
});

const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX_NAME!);
export const vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
  pineconeIndex,
  maxConcurrency: 5,
});

export async function indexTheDocument(filePath: string) {
  const loader = new PDFLoader(filePath, { splitPages: false });
  const docs = await loader.load() as { pageContent: string, metadata: any }[];

  if (!docs || docs.length === 0) {
    throw new Error("No documents loaded from the PDF file");
  }

  const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 100,
  });

  const texts = await textSplitter.splitText(docs[0]!.pageContent);
  console.log(texts);

  const documents = texts.map((chunk) => ({
    pageContent: chunk,
    metadata: docs[0]!.metadata,
  }));

  console.log("ADD TO VECTOR STORE");

  await vectorStore.addDocuments(documents);
  console.log("ADD TO VECTOR STORE COMPLETE✅"); 
}

// indexTheDocument("./my-company-knowledge-base.pdf")
