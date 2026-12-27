import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from groq import Groq
from app.config import settings
from app.services.supabase_service import supabase

router = APIRouter()
groq_client = Groq(api_key=settings.groq_api_key)

class FitAdviceRequest(BaseModel):
    image_base64: str
    base_garment: str = "hoodie"

@router.get("/assets")
def get_tryon_assets():
    res = supabase.table("tryon_assets").select("*").execute()
    return res.data

@router.post("/fit-advice")
def scan_fabric(req: FitAdviceRequest):
    if not req.image_base64.startswith("data:image/"):
        raise HTTPException(status_code=400, detail="Invalid base64 image format")

    system_prompt = (
        "You are a textile and 3D PBR material expert. Analyze the fabric shown in the image "
        "and return ONLY a valid JSON object with these exact keys:\n"
        "- color_hex: string (dominant hex color of the fabric, e.g. '#2F3E46')\n"
        "- fabric_preset: string (MUST be one of: 'cotton', 'wool', 'silk', 'nylon', 'denim', 'leather')\n"
        "- roughness: float between 0.1 and 1.0\n"
        "- metalness: float between 0.0 and 0.3\n"
        "- detected_material: string (short 3-5 word description, e.g. 'Heavyweight ribbed charcoal wool')\n"
        "- styling_note: string (1-2 concise sentences on how this material looks on the garment and what pairs well with it)"
    )

    try:
        completion = groq_client.chat.completions.create(
            model="qwen/qwen3.8-27b",
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": system_prompt},
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": f"Analyze this real-world fabric sample to clone it onto a 3D {req.base_garment}.",
                        },
                        {
                            "type": "image_url",
                            "image_url": {"url": req.image_base64},
                        },
                    ],
                },
            ],
            temperature=0.2,
        )

        pbr_data = json.loads(completion.choices[0].message.content)
        return pbr_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Fabric scan failed: {str(e)}")