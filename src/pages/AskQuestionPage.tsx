import React, { useState, useEffect } from "react";
import { ChevronLeft, Upload, X, Send } from "lucide-react";
import { supabase } from "../utils/supabase";

interface Props {
  onBack: () => void;
  onSuccess: () => void;
}

export function AskQuestionPage({ onBack, onSuccess }: Props) {
  const [user, setUser] = useState<any | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    const { data } = await supabase.auth.getUser();
    if (!data?.user) {
      alert("로그인이 필요합니다.");
      onBack();
      return;
    }
    setUser(data.user);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    if (images.length + files.length > 3) {
      alert("이미지는 최대 3개까지 업로드할 수 있습니다.");
      return;
    }

    setImages([...images, ...files]);

    // Create previews
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews((prev) => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
    setImagePreviews(imagePreviews.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!user) return;

    if (!title.trim()) {
      alert("제목을 입력해주세요.");
      return;
    }

    if (!description.trim()) {
      alert("질문 내용을 입력해주세요.");
      return;
    }

    setUploading(true);
    try {
      // 1. Create question
      const { data: questionData, error: questionError } = await supabase
        .from("questions")
        .insert({
          user_id: user.id,
          title: title.trim(),
          description: description.trim(),
          subject: subject.trim() || null,
        })
        .select()
        .single();

      if (questionError) throw questionError;

      // 2. Upload images if any
      if (images.length > 0) {
        const uploadPromises = images.map(async (file, index) => {
          const fileExt = file.name.split(".").pop();
          const fileName = `${questionData.id}_${index}.${fileExt}`;
          const filePath = `${user.id}/${fileName}`;

          // Upload to storage
          const { error: uploadError } = await supabase.storage
            .from("question-images")
            .upload(filePath, file);

          if (uploadError) throw uploadError;

          // Get public URL
          const { data: urlData } = supabase.storage
            .from("question-images")
            .getPublicUrl(filePath);

          // Save to database
          await supabase.from("question_images").insert({
            question_id: questionData.id,
            image_url: urlData.publicUrl,
            display_order: index,
          });
        });

        await Promise.all(uploadPromises);
      }

      alert("질문이 등록되었습니다!");
      onSuccess();
    } catch (e: any) {
      console.error("질문 등록 오류:", e);
      alert("질문 등록 중 오류가 발생했습니다: " + e.message);
    } finally {
      setUploading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-8">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={onBack}
            className="px-4 py-2 bg-white text-gray-700 rounded-lg font-semibold hover:bg-gray-100 transition-all flex items-center gap-2"
          >
            <ChevronLeft className="h-5 w-5" />
            뒤로
          </button>
          <h1 className="text-3xl font-bold text-gray-800">질문하기</h1>
        </div>

        {/* Form */}
        <div className="bg-white rounded-xl shadow-lg border p-8 space-y-6">
          {/* Subject */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              과목 (선택)
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="예: 화학, 물리, 생물 등"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              제목 *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="어떤 도움이 필요하신가요?"
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              질문 내용 *
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="문제나 질문에 대해 자세히 설명해주세요..."
              rows={10}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
            />
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              이미지 (최대 3장)
            </label>
            <div className="space-y-4">
              {/* Upload Button */}
              {images.length < 3 && (
                <label className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-50 text-blue-600 rounded-lg border-2 border-dashed border-blue-300 hover:bg-blue-100 transition-all cursor-pointer">
                  <Upload className="h-5 w-5" />
                  <span className="font-medium">이미지 선택</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                </label>
              )}

              {/* Image Previews */}
              {imagePreviews.length > 0 && (
                <div className="grid grid-cols-3 gap-4">
                  {imagePreviews.map((preview, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={preview}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg border-2 border-gray-200"
                      />
                      <button
                        onClick={() => removeImage(index)}
                        className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-gray-500">
              문제 이미지나 참고 자료를 첨부하면 더 정확한 답변을 받을 수
              있습니다
            </p>
          </div>

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={uploading}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-bold hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                업로드 중...
              </>
            ) : (
              <>
                <Send className="h-5 w-5" />
                질문 올리기
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
