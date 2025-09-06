# Jarvis PC Agent - AI Desktop Assistant

## Overview

This project is an AI-powered desktop assistant called "Jarvis" that provides computer use capabilities through natural language commands and voice input. The system allows users to control their PC through conversational AI, automating tasks like opening applications, typing text, clicking elements, and performing complex workflows. The architecture consists of a web-based dashboard (cloud orchestrator) that communicates with a local PC agent to execute actions safely on the user's computer.

The system is designed as a full-stack application with real-time WebSocket communication, comprehensive UI components, and robust safety features to prevent unauthorized or risky operations.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React + TypeScript**: Modern component-based UI using functional components with TypeScript for type safety
- **Vite Build System**: Fast development server and optimized production builds
- **TanStack Query**: Server state management and caching for API interactions
- **Shadcn/ui + Radix UI**: Comprehensive component library built on Radix primitives with Tailwind CSS styling
- **Wouter**: Lightweight client-side routing solution
- **Real-time Communication**: WebSocket integration for live communication with the PC agent

### Backend Architecture
- **Express.js Server**: RESTful API server with WebSocket support for real-time communication
- **TypeScript**: End-to-end type safety across frontend, backend, and shared schemas
- **WebSocket Server**: Real-time bidirectional communication for voice commands and action execution
- **Shared Schema**: Common TypeScript definitions and Zod validation schemas used across client and server

### Database & Storage
- **PostgreSQL with Neon**: Cloud-hosted PostgreSQL database for production scalability
- **Drizzle ORM**: Type-safe SQL query builder with schema migrations
- **Session Management**: User sessions, voice commands, action plans, and execution logs
- **Schema Design**: 
  - Users and authentication
  - Session tracking with command execution metrics
  - Voice command transcription and AI response storage
  - Action plan creation and step-by-step execution logging
  - System status monitoring

### Voice & AI Integration
- **Speech Recognition**: Browser-based Web Speech API for voice input transcription
- **OpenAI Integration**: GPT model integration for natural language processing and action plan generation
- **Voice Processing Pipeline**: Audio capture → transcription → AI analysis → action plan generation → execution
- **Safety Validation**: AI-powered risk assessment for commands requiring user confirmation

### PC Control Architecture
- **Desktop Controller Service**: Abstracted interface for executing system actions
- **Action Types**: Support for hotkeys, text input, mouse clicks, window management, OCR-based interactions
- **Safety Framework**: Confirmation dialogs for high-risk operations, action logging, and rollback capabilities
- **Cross-platform Design**: Extensible architecture for Windows/macOS/Linux support

### Security & Safety Features
- **Risk Assessment**: AI-powered evaluation of command safety levels (low/medium/high)
- **Confirmation Modals**: Required user approval for potentially dangerous operations
- **Action Logging**: Comprehensive audit trail of all executed commands
- **Session Management**: Secure session tracking with automatic cleanup

### Development & Deployment
- **Monorepo Structure**: Organized codebase with client/, server/, and shared/ directories
- **TypeScript Configuration**: Unified type checking across all packages
- **Path Aliases**: Clean import statements using @ prefixes for better code organization
- **Environment Management**: Separate development and production configurations

## External Dependencies

### Core Framework Dependencies
- **@neondatabase/serverless**: Neon PostgreSQL database client for serverless environments
- **drizzle-orm & drizzle-kit**: Type-safe ORM and database migration toolkit
- **express**: Web application framework for the backend API
- **ws**: WebSocket library for real-time client-server communication

### Frontend UI Dependencies  
- **@radix-ui/***: Comprehensive set of accessible UI primitives (dialogs, dropdowns, forms, etc.)
- **@tanstack/react-query**: Powerful data synchronization and caching library
- **wouter**: Lightweight routing library for React applications
- **tailwindcss**: Utility-first CSS framework for responsive design
- **class-variance-authority**: Utility for creating type-safe component variants

### AI & Voice Processing
- **openai**: Official OpenAI API client for GPT model integration
- **Web Speech API**: Browser-native speech recognition (no external dependency)

### Development Tools
- **vite**: Next-generation frontend build tool with HMR
- **tsx**: TypeScript execution environment for development
- **esbuild**: Fast JavaScript/TypeScript bundler for production builds

### Authentication & Session Management
- **connect-pg-simple**: PostgreSQL session store for Express sessions

The architecture emphasizes type safety, real-time communication, and user safety while providing a comprehensive desktop automation platform through conversational AI.