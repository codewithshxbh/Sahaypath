#!/usr/bin/env python3
"""
PaddleOCR service for document verification
Extracts text from images for verification purposes
"""

import sys
import json
import os
from paddleocr import PaddleOCR
import cv2
import numpy as np
from PIL import Image
import argparse

def extract_text_from_image(image_path, language='en'):
    """
    Extract text from image using PaddleOCR
    
    Args:
        image_path (str): Path to the image file
        language (str): Language for OCR (default: 'en')
    
    Returns:
        dict: Extracted text and confidence scores
    """
    try:
        # Initialize PaddleOCR
        ocr = PaddleOCR(use_angle_cls=True, lang=language, show_log=False)
        
        # Read image
        if not os.path.exists(image_path):
            return {"error": f"Image file not found: {image_path}"}
        
        # Perform OCR
        result = ocr.ocr(image_path, cls=True)
        
        # Parse results
        extracted_data = []
        all_text = []
        
        if result and result[0]:
            for line in result[0]:
                bbox, (text, confidence) = line
                extracted_data.append({
                    "text": text,
                    "confidence": float(confidence),
                    "bbox": bbox
                })
                all_text.append(text)
        
        return {
            "success": True,
            "extracted_text": " ".join(all_text),
            "detailed_results": extracted_data,
            "total_lines": len(extracted_data)
        }
        
    except Exception as e:
        return {"error": str(e)}

def extract_aadhaar_info(extracted_text):
    """
    Extract Aadhaar-specific information from text
    
    Args:
        extracted_text (str): OCR extracted text
    
    Returns:
        dict: Parsed Aadhaar information
    """
    import re
    
    # Aadhaar number pattern (12 digits, can be space separated)
    aadhaar_pattern = r'\b(\d{4}\s?\d{4}\s?\d{4})\b'
    
    # Name patterns (after "Name" or before Aadhaar number)
    name_patterns = [
        r'(?:Name|नाम)[:\s]*([A-Za-z\s]+?)(?:\d|\n|$)',
        r'([A-Z][A-Za-z\s]+?)\s+\d{4}\s?\d{4}\s?\d{4}'
    ]
    
    # DOB patterns
    dob_patterns = [
        r'(?:DOB|Date of Birth|जन्म तिथि)[:\s]*(\d{2}[/-]\d{2}[/-]\d{4})',
        r'(\d{2}[/-]\d{2}[/-]\d{4})'
    ]
    
    # Gender patterns
    gender_patterns = [
        r'(?:Gender|लिंग)[:\s]*(Male|Female|MALE|FEMALE|पुरुष|महिला)',
        r'\b(Male|Female|MALE|FEMALE)\b'
    ]
    
    result = {}
    
    # Extract Aadhaar number
    aadhaar_match = re.search(aadhaar_pattern, extracted_text)
    if aadhaar_match:
        result['aadhaar_number'] = re.sub(r'\s', '', aadhaar_match.group(1))
    
    # Extract name
    for pattern in name_patterns:
        name_match = re.search(pattern, extracted_text, re.IGNORECASE)
        if name_match:
            result['name'] = name_match.group(1).strip()
            break
    
    # Extract DOB
    for pattern in dob_patterns:
        dob_match = re.search(pattern, extracted_text)
        if dob_match:
            result['date_of_birth'] = dob_match.group(1)
            break
    
    # Extract Gender
    for pattern in gender_patterns:
        gender_match = re.search(pattern, extracted_text, re.IGNORECASE)
        if gender_match:
            result['gender'] = gender_match.group(1).lower()
            break
    
    return result

def main():
    parser = argparse.ArgumentParser(description='PaddleOCR Text Extraction')
    parser.add_argument('image_path', help='Path to the image file')
    parser.add_argument('--language', default='en', help='Language for OCR (default: en)')
    parser.add_argument('--extract-aadhaar', action='store_true', help='Extract Aadhaar-specific info')
    
    args = parser.parse_args()
    
    # Extract text from image
    result = extract_text_from_image(args.image_path, args.language)
    
    if result.get("success") and args.extract_aadhaar:
        # Extract Aadhaar-specific information
        aadhaar_info = extract_aadhaar_info(result["extracted_text"])
        result["aadhaar_info"] = aadhaar_info
    
    # Output JSON result
    print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()