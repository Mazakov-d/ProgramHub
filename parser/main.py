from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import PyPDF2
import io
import json
from typing import List, Dict, Any, Optional
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="ProgramHub File Parser", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict this to your domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ParsedProgram(BaseModel):
    title: str
    description: Optional[str] = None  # Brief overview
    content: Optional[str] = None      # The actual program (exercises, series, reps, etc.)
    type: str = "general"
    sessions: List[Dict[str, Any]] = []
    metadata: Dict[str, Any] = {}

class ParseResponse(BaseModel):
    success: bool
    data: Optional[ParsedProgram] = None
    error: Optional[str] = None
    file_info: Dict[str, Any]

def parse_excel(file_content: bytes, filename: str) -> ParsedProgram:
    """Parse Excel files and extract program data"""
    try:
        # Read Excel file
        df = pd.read_excel(io.BytesIO(file_content))
        
        # Extract basic info
        title = filename.replace('.xlsx', '').replace('.xls', '')
        description = f"Program imported from {filename}"
        
        # Extract content from Excel data
        content_lines = []
        for index, row in df.iterrows():
            if index == 0:  # Skip header
                continue
            row_content = []
            for col in df.columns:
                if pd.notna(row[col]):
                    row_content.append(f"{col}: {row[col]}")
            if row_content:
                content_lines.append(" | ".join(row_content))
        
        content = "\n\n".join(content_lines) if content_lines else f"Program content imported from {filename}"
        
        # Try to detect program type from content
        program_type = "general"
        if any(keyword in str(df.values).lower() for keyword in ['workout', 'exercise', 'fitness']):
            program_type = "fitness"
        elif any(keyword in str(df.values).lower() for keyword in ['study', 'learn', 'course']):
            program_type = "learning"
        elif any(keyword in str(df.values).lower() for keyword in ['diet', 'nutrition', 'meal']):
            program_type = "nutrition"
        
        # Extract sessions from rows
        sessions = []
        for index, row in df.iterrows():
            if index == 0:  # Skip header
                continue
                
            session_data = {}
            for col in df.columns:
                if pd.notna(row[col]):
                    session_data[str(col).lower()] = str(row[col])
            
            if session_data:
                sessions.append({
                    "title": f"Session {index}",
                    "description": f"Imported from {filename}",
                    "data": session_data,
                    "order": index
                })
        
        return ParsedProgram(
            title=title,
            description=description,
            content=content,
            type=program_type,
            sessions=sessions,
            metadata={
                "source_file": filename,
                "file_type": "excel",
                "rows_parsed": len(sessions),
                "columns": list(df.columns)
            }
        )
        
    except Exception as e:
        logger.error(f"Error parsing Excel file: {e}")
        raise HTTPException(status_code=400, detail=f"Failed to parse Excel file: {str(e)}")

def parse_pdf(file_content: bytes, filename: str) -> ParsedProgram:
    """Parse PDF files and extract program data"""
    try:
        # Read PDF
        pdf_reader = PyPDF2.PdfReader(io.BytesIO(file_content))
        
        # Extract text from all pages
        text_content = ""
        for page in pdf_reader.pages:
            text_content += page.extract_text()
        
        # Basic parsing logic
        title = filename.replace('.pdf', '')
        description = f"Program imported from {filename}"
        
        # Extract content - use the full text as the program content
        content = text_content if text_content.strip() else f"Program content imported from {filename}"
        
        # Try to detect program type
        program_type = "general"
        text_lower = text_content.lower()
        if any(keyword in text_lower for keyword in ['workout', 'exercise', 'fitness', 'training']):
            program_type = "fitness"
        elif any(keyword in text_lower for keyword in ['study', 'learn', 'course', 'education']):
            program_type = "learning"
        elif any(keyword in text_lower for keyword in ['diet', 'nutrition', 'meal', 'food']):
            program_type = "nutrition"
        
        # Split content into sessions (basic approach)
        paragraphs = text_content.split('\n\n')
        sessions = []
        
        for i, paragraph in enumerate(paragraphs[:10]):  # Limit to first 10 paragraphs
            if len(paragraph.strip()) > 20:  # Only meaningful paragraphs
                sessions.append({
                    "title": f"Section {i+1}",
                    "description": paragraph.strip()[:200] + "..." if len(paragraph) > 200 else paragraph.strip(),
                    "data": {"content": paragraph.strip()},
                    "order": i+1
                })
        
        return ParsedProgram(
            title=title,
            description=description,
            content=content,
            type=program_type,
            sessions=sessions,
            metadata={
                "source_file": filename,
                "file_type": "pdf",
                "pages": len(pdf_reader.pages),
                "sections_parsed": len(sessions)
            }
        )
        
    except Exception as e:
        logger.error(f"Error parsing PDF file: {e}")
        raise HTTPException(status_code=400, detail=f"Failed to parse PDF file: {str(e)}")

def parse_csv(file_content: bytes, filename: str) -> ParsedProgram:
    """Parse CSV files and extract program data"""
    try:
        # Read CSV
        df = pd.read_csv(io.BytesIO(file_content))
        
        title = filename.replace('.csv', '')
        description = f"Program imported from {filename}"
        
        # Detect program type
        program_type = "general"
        if any(keyword in str(df.values).lower() for keyword in ['workout', 'exercise', 'fitness']):
            program_type = "fitness"
        elif any(keyword in str(df.values).lower() for keyword in ['study', 'learn', 'course']):
            program_type = "learning"
        elif any(keyword in str(df.values).lower() for keyword in ['diet', 'nutrition', 'meal']):
            program_type = "nutrition"
        
        # Extract content from CSV data
        content_lines = []
        for index, row in df.iterrows():
            if index == 0:  # Skip header
                continue
            row_content = []
            for col in df.columns:
                if pd.notna(row[col]):
                    row_content.append(f"{col}: {row[col]}")
            if row_content:
                content_lines.append(" | ".join(row_content))
        
        content = "\n\n".join(content_lines) if content_lines else f"Program content imported from {filename}"
        
        # Extract sessions
        sessions = []
        for index, row in df.iterrows():
            if index == 0:  # Skip header
                continue
                
            session_data = {}
            for col in df.columns:
                if pd.notna(row[col]):
                    session_data[str(col).lower()] = str(row[col])
            
            if session_data:
                sessions.append({
                    "title": f"Session {index}",
                    "description": f"Imported from {filename}",
                    "data": session_data,
                    "order": index
                })
        
        return ParsedProgram(
            title=title,
            description=description,
            content=content,
            type=program_type,
            sessions=sessions,
            metadata={
                "source_file": filename,
                "file_type": "csv",
                "rows_parsed": len(sessions),
                "columns": list(df.columns)
            }
        )
        
    except Exception as e:
        logger.error(f"Error parsing CSV file: {e}")
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV file: {str(e)}")

@app.post("/parse", response_model=ParseResponse)
async def parse_file(file: UploadFile = File(...)):
    """Parse uploaded file and return structured program data"""
    try:
        # Read file content
        content = await file.read()
        
        # Get file extension
        file_extension = file.filename.lower().split('.')[-1] if '.' in file.filename else ''
        
        # Parse based on file type
        if file_extension in ['xlsx', 'xls']:
            parsed_data = parse_excel(content, file.filename)
        elif file_extension == 'pdf':
            parsed_data = parse_pdf(content, file.filename)
        elif file_extension == 'csv':
            parsed_data = parse_csv(content, file.filename)
        else:
            raise HTTPException(
                status_code=400, 
                detail=f"Unsupported file type: {file_extension}. Supported types: xlsx, xls, pdf, csv"
            )
        
        return ParseResponse(
            success=True,
            data=parsed_data,
            file_info={
                "filename": file.filename,
                "size": len(content),
                "type": file.content_type,
                "extension": file_extension
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error parsing file: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "file-parser"}

@app.get("/supported-formats")
async def get_supported_formats():
    """Get list of supported file formats"""
    return {
        "supported_formats": [
            {
                "extension": "xlsx",
                "name": "Excel Spreadsheet",
                "description": "Microsoft Excel files (.xlsx, .xls)"
            },
            {
                "extension": "pdf",
                "name": "PDF Document",
                "description": "Portable Document Format files"
            },
            {
                "extension": "csv",
                "name": "CSV File",
                "description": "Comma-separated values files"
            }
        ]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
