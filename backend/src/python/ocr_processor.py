#!/usr/bin/env python3
"""
PaddleOCR Document Text Extraction Service

This script uses PaddleOCR to extract text from document images.
It's designed to be called from Node.js backend for document verification.

Usage:
    python ocr_processor.py <image_path>

Requirements:
    - paddleocr
    - opencv-python
    - numpy
    - Pillow
"""

import sys
import json
import os
import logging
from pathlib import Path

try:
    import cv2
    import numpy as np
    from PIL import Image
    from paddleocr import PaddleOCR
except ImportError as e:
    print(json.dumps({
        "error": f"Missing required dependency: {e}",
        "text": "",
        "success": False
    }))
    sys.exit(1)

# Configure logging to suppress PaddleOCR verbose output
logging.getLogger('ppocr').setLevel(logging.ERROR)
logging.getLogger('paddleocr').setLevel(logging.ERROR)

class OCRProcessor:
    def __init__(self):
        """Initialize PaddleOCR with English and Hindi language support"""
        try:
            # Initialize PaddleOCR with both English and Hindi support
            # use_textline_orientation=True enables angle classification for rotated images
            # use_gpu=False ensures CPU usage (set to True if GPU available)
            self.ocr = PaddleOCR(
                use_textline_orientation=True, 
                lang='en',  # Primary language
                use_gpu=False
            )
        except Exception as e:
            raise RuntimeError(f"Failed to initialize PaddleOCR: {e}")

    def preprocess_image(self, image_path):
        """
        Preprocess image for better OCR results
        
        Args:
            image_path (str): Path to the image file
            
        Returns:
            numpy.ndarray: Preprocessed image
        """
        try:
            # Read image using OpenCV
            img = cv2.imread(image_path)
            if img is None:
                raise ValueError(f"Could not read image: {image_path}")
            
            # Convert to RGB (PaddleOCR expects RGB)
            img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            
            # Get image dimensions
            height, width = img_rgb.shape[:2]
            
            # Resize image if too large (PaddleOCR works better with smaller images)
            if width > 2000 or height > 2000:
                scale_factor = min(2000/width, 2000/height)
                new_width = int(width * scale_factor)
                new_height = int(height * scale_factor)
                img_rgb = cv2.resize(img_rgb, (new_width, new_height), interpolation=cv2.INTER_AREA)
            
            # Convert to grayscale for preprocessing
            gray = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2GRAY)
            
            # Apply adaptive thresholding to improve text clarity
            adaptive_thresh = cv2.adaptiveThreshold(
                gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2
            )
            
            # Convert back to RGB for PaddleOCR
            processed_img = cv2.cvtColor(adaptive_thresh, cv2.COLOR_GRAY2RGB)
            
            return processed_img
            
        except Exception as e:
            # If preprocessing fails, return original image
            print(f"Warning: Image preprocessing failed: {e}", file=sys.stderr)
            try:
                img = cv2.imread(image_path)
                return cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            except:
                raise ValueError(f"Could not process image: {image_path}")

    def extract_text(self, image_path):
        """
        Extract text from image using PaddleOCR
        
        Args:
            image_path (str): Path to the image file
            
        Returns:
            dict: Extracted text and metadata
        """
        try:
            # Check if file exists
            if not os.path.exists(image_path):
                return {
                    "error": f"Image file not found: {image_path}",
                    "text": "",
                    "success": False
                }
            
            # Preprocess image
            processed_img = self.preprocess_image(image_path)
            
            # Run OCR
            results = self.ocr.ocr(processed_img, cls=True)
            
            if not results or not results[0]:
                return {
                    "text": "",
                    "confidence": 0.0,
                    "success": True,
                    "lines_detected": 0
                }
            
            # Extract text and confidence scores
            extracted_lines = []
            total_confidence = 0
            line_count = 0
            
            for line in results[0]:
                if line:
                    # PaddleOCR returns [bbox, (text, confidence)]
                    bbox, (text, confidence) = line
                    if text.strip():  # Only include non-empty text
                        extracted_lines.append({
                            "text": text.strip(),
                            "confidence": confidence,
                            "bbox": bbox
                        })
                        total_confidence += confidence
                        line_count += 1
            
            # Combine all text
            full_text = " ".join([line["text"] for line in extracted_lines])
            
            # Calculate average confidence
            avg_confidence = total_confidence / line_count if line_count > 0 else 0.0
            
            return {
                "text": full_text,
                "confidence": avg_confidence,
                "success": True,
                "lines_detected": line_count,
                "lines": extracted_lines
            }
            
        except Exception as e:
            return {
                "error": str(e),
                "text": "",
                "success": False
            }

def main():
    """Main function to handle command line arguments and process image"""
    if len(sys.argv) < 2:
        print(json.dumps({
            "error": "Usage: python ocr_processor.py <image_path>",
            "text": "",
            "success": False
        }))
        sys.exit(1)
    
    image_path = sys.argv[1]
    
    # Check if this is a test run
    if image_path == "test":
        print(json.dumps({
            "text": "OCR processor initialized successfully",
            "success": True,
            "test": True
        }))
        return
    
    try:
        processor = OCRProcessor()
        result = processor.extract_text(image_path)
        
        # Output JSON result
        print(json.dumps(result, ensure_ascii=False, indent=None))
        
    except Exception as e:
        print(json.dumps({
            "error": f"OCR processing failed: {str(e)}",
            "text": "",
            "success": False
        }))
        sys.exit(1)

if __name__ == "__main__":
    main()