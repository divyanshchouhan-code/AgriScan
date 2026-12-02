
import io
from pathlib import Path
from contextlib import asynccontextmanager

import numpy as np
import tensorflow as tf


from PIL import Image, ImageOps, UnidentifiedImageError
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware



# ---------------------------------------
# CONFIGURATION
# ---------------------------------------

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = (
    BASE_DIR / "model" / "agriscan_best_model.keras"
)

IMG_SIZE = 224

CLASS_NAMES = [
    "Tomato Bacterial Spot",
    "Tomato Early Blight",
    "Tomato Healthy",
    "Tomato Late Blight",
    "Tomato Leaf Mold"
]


# ---------------------------------------
# LOAD TRAINED MODEL
# ---------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):

    print("Loading AgriScan model...")

    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Model file not found: {MODEL_PATH}"
        )

    app.state.model = tf.keras.models.load_model(
        MODEL_PATH
    )

    print("AgriScan model loaded successfully!")

    yield

    print("AgriScan backend shutting down.")


# ---------------------------------------
# CREATE FASTAPI APPLICATION
# ---------------------------------------

app = FastAPI(
    title="AgriScan API",
    description="Tomato leaf disease detection using MobileNetV2",
    version="1.0.0",
    lifespan=lifespan
)


# ---------------------------------------
# CORS CONFIGURATION
# ---------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ---------------------------------------
# IMAGE PREDICTION FUNCTION
# ---------------------------------------

def predict_disease(image: Image.Image, model):

    # Convert uploaded image to RGB
    image = image.convert("RGB")

    # Convert image into NumPy array
    image_array = np.array(
        image,
        dtype=np.float32
    )

    # Resize using TensorFlow
    image_tensor = tf.convert_to_tensor(
        image_array
    )

    image_tensor = tf.image.resize(
        image_tensor,
        (IMG_SIZE, IMG_SIZE)
    )

    # Apply the same preprocessing used during training
    image_tensor = tf.keras.applications.mobilenet_v2.preprocess_input(
        image_tensor
    )

    # Add batch dimension
    image_tensor = tf.expand_dims(
        image_tensor,
        axis=0
    )

    # Generate predictions
    predictions = model.predict(
        image_tensor,
        verbose=0
    )[0]

    # Find predicted class
    predicted_index = int(
        np.argmax(predictions)
    )

    predicted_class = CLASS_NAMES[
        predicted_index
    ]

    confidence = float(
        predictions[predicted_index]
    )

    # Prepare all class scores
    class_scores = {
        name: round(float(score), 6)
        for name, score in zip(
            CLASS_NAMES,
            predictions
        )
    }

    return {
        "predicted_class": predicted_class,
        "confidence": round(confidence, 6),
        "class_scores": class_scores
    }


# ---------------------------------------
# ROOT ROUTE
# ---------------------------------------

@app.get("/")
def home():

    return {
        "message": "Welcome to AgriScan API",
        "status": "running"
    }


# ---------------------------------------
# HEALTH CHECK ROUTE
# ---------------------------------------

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "model_loaded": hasattr(app.state, "model")
    }


# ---------------------------------------
# DISEASE PREDICTION ROUTE
# ---------------------------------------

@app.post("/predict")
async def predict(
    file: UploadFile = File(...)
):

    # Validate file extension
    allowed_types = [
        "image/jpeg",
        "image/png",
        "image/jpg"
    ]

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Only JPG and PNG images are supported."
        )

    try:

        # Read uploaded file
        contents = await file.read()

        if not contents:
            raise HTTPException(
                status_code=400,
                detail="Uploaded image is empty."
            )

        # Open image
        image = Image.open(
            io.BytesIO(contents)
        )

        image.load()

        # Normalize image orientation
        image = ImageOps.exif_transpose(image)

        # Make prediction
        result = predict_disease(
            image,
            app.state.model
        )

        return {
            "success": True,
            "filename": file.filename,
            **result
        }

    except HTTPException:
        raise

    except (UnidentifiedImageError, OSError):
        raise HTTPException(
            status_code=400,
            detail="Invalid or corrupted image file."
        )

    except Exception as error:

        print("Prediction error:", error)

        raise HTTPException(
            status_code=500,
            detail="An error occurred while predicting the image."
        )

    finally:
        await file.close()
