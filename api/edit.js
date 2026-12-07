export const config = {
  api: {
    bodyParser: {
      sizeLimit: "4mb"
    }
  }
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "শুধু POST অনুরোধ গ্রহণ করা হয়।"
    });
  }

  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "Vercel-এ OPENAI_API_KEY সেট করা হয়নি।"
      });
    }

    const { image, mimeType, prompt } = req.body || {};

    if (!image || !prompt || !mimeType) {
      return res.status(400).json({
        error: "ছবি ও নির্দেশ দুটোই দিতে হবে।"
      });
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
      return res.status(400).json({
        error: "JPG, PNG অথবা WEBP ছবি দাও।"
      });
    }

    if (image.length > 3_500_000) {
      return res.status(413).json({
        error: "ছবিটি বড়। ছোট ছবি আপলোড করো।"
      });
    }

    const imageBuffer = Buffer.from(image, "base64");

    const form = new FormData();
    form.append("model", "gpt-image-2.6-sunburst");
    form.append("prompt", prompt);
    form.append(
      "image[]",
      new Blob([imageBuffer], { type: mimeType }),
      "photo.jpg"
    );

    const response = await fetch(
      "https://api.openai.com/v1/images/edits",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`
        },
        body: form
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: result.error?.message || "AI ছবি এডিট করতে পারেনি।"
      });
    }

    const editedImage = result.data?.[0]?.b64_json;

    if (!editedImage) {
      return res.status(500).json({
        error: "AI থেকে ছবি পাওয়া যায়নি।"
      });
    }

    return res.status(200).json({
      image: editedImage
    });

  } catch (error) {
    return res.status(500).json({
      error: "সার্ভারে সমস্যা হয়েছে। আবার চেষ্টা করো।"
    });
  }
}
