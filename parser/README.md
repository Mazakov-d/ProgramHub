# ProgramHub File Parser Service

A Python FastAPI service that automatically parses Excel, PDF, and CSV files to extract program data for ProgramHub.

## 🚀 Features

- **Multi-format Support**: Excel (.xlsx, .xls), PDF, and CSV files
- **Smart Parsing**: Automatically detects program type and extracts structured data
- **Session Extraction**: Converts file content into program sessions
- **Type Detection**: Identifies program categories (fitness, learning, nutrition, etc.)
- **RESTful API**: Easy integration with web and mobile applications

## 📋 Requirements

- Python 3.8+
- pip (Python package manager)

## 🛠️ Installation

1. **Navigate to the parser directory:**
   ```bash
   cd parser
   ```

2. **Run the startup script:**
   ```bash
   ./start.sh
   ```

   This script will:
   - Create a virtual environment
   - Install all dependencies
   - Start the FastAPI service

3. **Manual installation (alternative):**
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   python main.py
   ```

## 🌐 API Endpoints

### Health Check
```
GET /health
```
Returns service status.

### Supported Formats
```
GET /supported-formats
```
Returns list of supported file formats.

### Parse File
```
POST /parse
```
Upload and parse a file.

**Request:**
- Content-Type: `multipart/form-data`
- Body: `file` field containing the file

**Response:**
```json
{
  "success": true,
  "data": {
    "title": "Program Title",
    "description": "Program Description",
    "type": "fitness",
    "sessions": [
      {
        "title": "Session 1",
        "description": "Session description",
        "data": {...},
        "order": 1
      }
    ],
    "metadata": {
      "source_file": "workout.xlsx",
      "file_type": "excel",
      "rows_parsed": 5,
      "columns": ["Exercise", "Sets", "Reps"]
    }
  },
  "file_info": {
    "filename": "workout.xlsx",
    "size": 1024,
    "type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "extension": "xlsx"
  }
}
```

## 📁 Supported File Types

### Excel Files (.xlsx, .xls)
- **Parsing**: Uses pandas and openpyxl
- **Data Extraction**: Converts rows to sessions, columns to data fields
- **Type Detection**: Analyzes content for fitness, learning, or nutrition keywords

### PDF Files (.pdf)
- **Parsing**: Uses PyPDF2 for text extraction
- **Content Processing**: Splits text into meaningful sections
- **Session Creation**: Converts paragraphs into program sessions

### CSV Files (.csv)
- **Parsing**: Uses pandas for structured data reading
- **Row Processing**: Converts each row into a session
- **Column Mapping**: Maps CSV columns to session data

## 🔧 Configuration

The service runs on port 8000 by default. To change this, modify the `main.py` file:

```python
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)  # Change port here
```

## 📱 Integration

### Web Application
- Drag & drop file upload
- Real-time parsing feedback
- Auto-fill form with parsed data

### Mobile Application
- Document picker integration
- File size validation
- Parsing status indicators

## 🚨 Error Handling

The service provides detailed error messages for:
- Unsupported file types
- File parsing failures
- Invalid file formats
- Server errors

## 🔒 Security Notes

- **CORS**: Currently allows all origins (configure for production)
- **File Size**: 10MB limit enforced by client applications
- **File Validation**: Type checking on both client and server

## 🧪 Testing

Test the service with sample files:

1. **Excel**: Create a workout spreadsheet with columns like "Exercise", "Sets", "Reps"
2. **PDF**: Upload a fitness program document
3. **CSV**: Use a comma-separated file with program data

## 🐛 Troubleshooting

### Common Issues

1. **Port already in use**: Change port in `main.py`
2. **Dependencies missing**: Run `pip install -r requirements.txt`
3. **File parsing fails**: Check file format and size
4. **CORS errors**: Verify CORS configuration for your domain

### Logs

The service logs all parsing attempts and errors. Check console output for debugging information.

## 📈 Future Enhancements

- **More file formats**: Word documents, text files
- **Advanced parsing**: Machine learning for better content understanding
- **Template support**: Predefined parsing templates for common formats
- **Batch processing**: Multiple file upload and parsing
- **Custom parsers**: User-defined parsing rules

## 🤝 Contributing

To add support for new file types:

1. Add new parsing function (e.g., `parse_word()`)
2. Update file type detection in `parse_file()`
3. Add new dependencies to `requirements.txt`
4. Update documentation

## 📄 License

This service is part of the ProgramHub project.
