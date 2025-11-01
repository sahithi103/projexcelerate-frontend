from groq import Groq
import json
import os
from dotenv import load_dotenv
from typing import Dict, Any   # <-- Add this import

# Load environment variables
load_dotenv()
groq_api_key = os.getenv("GROQ_API_KEY")


class GroqRoadmapGenerator:
    """Free roadmap generation using Groq (Llama 3)"""
    
    def __init__(self, api_key: str):
        self.client = Groq(api_key=api_key)
        self.model = "llama-3.1-70b-versatile"  # FREE and powerful
    
    def generate_roadmap(self, system_prompt: str, user_prompt: str) -> Dict[str, Any]:
        """Generate roadmap using Groq"""
        try:
            # Call Groq API
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.7,
                max_tokens=8000,
                response_format={"type": "json_object"}  # ✅ JSON mode
            )
            
            # Parse JSON response
            roadmap_data = json.loads(response.choices[0].message.content)
            
            return roadmap_data
        
        except json.JSONDecodeError as e:
            raise ValueError(f"Could not parse JSON from Groq: {str(e)}")
        except Exception as e:
            raise Exception(f"Groq API error: {str(e)}")
