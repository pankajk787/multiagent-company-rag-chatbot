import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { vectorStore } from "./vectorStore";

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
