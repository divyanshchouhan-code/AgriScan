
import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:8000",
});

export const predictDisease = async (imageFile) => {
  const formData = new FormData();

  formData.append("file", imageFile);

  const response = await API.post("/predict", formData);

  return response.data;
};
