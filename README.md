# Smart Customer Chatbot - Multi-Agent RAG System

A sophisticated customer support chatbot built with multi-agent architecture using LangChain and LangGraph. This system implements Retrieval-Augmented Generation (RAG) to provide intelligent responses for an ed-tech company specializing in software development and generative AI courses.

## Features

- **Multi-Agent Architecture**: Separate agents for front desk support, marketing, and learning support
- **RAG Implementation**: Uses Pinecone vector database for knowledge base retrieval
- **Intelligent Routing**: Automatically routes customer queries to the appropriate support team
- **Context-Aware Responses**: Retrieves relevant information from indexed documents
- **Discount and Offer Management**: Handles promotional queries with real-time offer data

## Tech Stack

- **Framework**: LangChain + LangGraph for multi-agent orchestration
- **LLM**: Google Gemini (text-embedding-004 for embeddings, configurable model for chat)
- **Vector Database**: Pinecone
- **Runtime**: Bun
- **Language**: TypeScript

## Setup Instructions

### Prerequisites

- Node.js (Bun runtime recommended)
- Pinecone account and API key
- Google AI API key (for Gemini)

### Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
GEMINI_API_KEY=your_google_ai_api_key_here
PINECONE_API_KEY=your_pinecone_api_key_here
PINECONE_INDEX_NAME=your_pinecone_index_name
```

### Installation

1. Install dependencies:
```bash
bun install
```

### Vector Database Setup

Before running the chatbot, you need to index your knowledge base documents into Pinecone:

1. Prepare your PDF knowledge base file (e.g., `my-company-knowledge-base.pdf`)
2. Run the indexing script:
```bash
bun run indexDocs.ts
```

This will:
- Load the PDF document
- Split it into chunks
- Generate embeddings using Google Gemini
- Store the vectors in your Pinecone index

**Note**: Run this step separately whenever you need to update or add new documents to the knowledge base.

### Running the Chatbot

Start the multi-agent chatbot:

```bash
bun run graph.ts
```

The system will initialize and be ready to handle customer queries through the defined conversation flow.

## Project Structure

- `graph.ts` - Main multi-agent orchestration logic
- `tools.ts` - Custom tools for offers and knowledge retrieval
- `vectorStore.ts` - Vector database configuration
- `indexDocs.ts` - Document indexing utility
- `state.ts` - State management for the conversation graph
- `model.ts` - LLM model configuration

## How It Works

1. **Front Desk Support**: Initial triage of customer queries
2. **Intelligent Routing**: Classifies queries as marketing, learning, or general support
3. **Specialized Agents**:
   - Marketing Agent: Handles discounts, offers, and promotions
   - Learning Agent: Provides course information, syllabus details, and study guidance
4. **RAG Retrieval**: Learning agent uses vector search to retrieve relevant context from indexed documents

## Customization

- Modify agent prompts in `graph.ts`
- Add new tools in `tools.ts`
- Update vector store configuration in `vectorStore.ts`
- Adjust document chunking parameters in `indexDocs.ts`

