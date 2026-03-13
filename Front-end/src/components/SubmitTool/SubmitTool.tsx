import { useState, useEffect, ChangeEvent, FormEvent } from "react";
import api from "../../api/axios";
import "./SubmitTool.css";

const categoryOptions = [
  "Chatbot",
  "Image Generation",
  "Writing Assistant",
  "Code Assistant",
  "Data Analysis",
  "Video Generation",
  "Audio / Music",
  "Productivity",
  "Research",
  "Education",
  "Other",
];

const primaryUserOptions = [
  "Students",
  "Educators",
  "Researchers",
  "Developers",
  "Marketers",
  "Designers",
  "Business Professionals",
  "Content Creators",
  "General Public",
  "Other",
];

type FormDataType = {
  contactAllowed: boolean;
  title: string;
  description: string;
  toolURL: string;
  keyWords: string;
  aiToolUsed: string;
  category: string;
  primaryUser: string;
  exampleInput: string;
  exampleOutput: string;
  strengths: string;
  weaknesses: string;
  otherComments: string;
  rating: number;
  dateSubmitted: string;
};

type CurrentUser = {
  _id: string;
  name: string;
  email: string;
  role?: string;
};

type CurrentUserResponse = {
  user: CurrentUser;
};

type TextFieldName = keyof Pick<
  FormDataType,
  | "title"
  | "description"
  | "toolURL"
  | "keyWords"
  | "aiToolUsed"
  | "exampleInput"
  | "exampleOutput"
  | "strengths"
  | "weaknesses"
  | "otherComments"
>;

type FieldConfig = {
  name: TextFieldName;
  label: string;
  isTextArea?: boolean;
};

const fields: FieldConfig[] = [
  { name: "title", label: "Title of Submission" },
  { name: "description", label: "Abstract", isTextArea: true },
  { name: "toolURL", label: "Tool URL" },
  { name: "keyWords", label: "Key Words" },
  { name: "aiToolUsed", label: "AI Tool Used" },
  { name: "exampleInput", label: "Example Input", isTextArea: true },
  { name: "exampleOutput", label: "Example Output", isTextArea: true },
  { name: "strengths", label: "Strengths", isTextArea: true },
  { name: "weaknesses", label: "Weaknesses", isTextArea: true },
  { name: "otherComments", label: "Other Comments", isTextArea: true },
];

const initialFormData = (): FormDataType => ({
  contactAllowed: false,
  title: "",
  description: "",
  toolURL: "",
  keyWords: "",
  aiToolUsed: "",
  category: "",
  primaryUser: "",
  exampleInput: "",
  exampleOutput: "",
  strengths: "",
  weaknesses: "",
  otherComments: "",
  rating: 0,
  dateSubmitted: new Date().toISOString().split("T")[0],
});

export default function SubmitTool() {
  const [formData, setFormData] = useState<FormDataType>(initialFormData());
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const [loadingUser, setLoadingUser] = useState(true);

  useEffect(() => {
    const loadCurrentUser = async () => {
      try {
        const res = await api.get<CurrentUserResponse>("/auth/me", {
          withCredentials: true,
        });
        setCurrentUser(res.data.user);
      } catch (error) {
        console.error("Failed to load current user:", error);
        setCurrentUser(null);
      } finally {
        setLoadingUser(false);
      }
    };

    loadCurrentUser();
  }, []);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const target = e.target;
    const { name, value } = target;

    if (target instanceof HTMLInputElement && target.type === "checkbox") {
      setFormData((prev) => ({
        ...prev,
        [name]: target.checked,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setImageFile(file);

    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setImagePreview("");
    }
  };

  const handleRatingClick = (star: number) => {
    setFormData((prev) => ({
      ...prev,
      rating: prev.rating === star ? 0 : star,
    }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const submissionData = new FormData();

    submissionData.append("title", formData.title.trim());
    submissionData.append("description", formData.description.trim());
    submissionData.append("toolURL", formData.toolURL.trim());
    submissionData.append("keyWords", formData.keyWords.trim());
    submissionData.append("aiToolUsed", formData.aiToolUsed.trim());
    submissionData.append("category", formData.category.trim());
    submissionData.append("primaryUser", formData.primaryUser.trim());
    submissionData.append("exampleInput", formData.exampleInput.trim());
    submissionData.append("exampleOutput", formData.exampleOutput.trim());
    submissionData.append("strengths", formData.strengths.trim());
    submissionData.append("weaknesses", formData.weaknesses.trim());
    submissionData.append("otherComments", formData.otherComments.trim());

    if (formData.rating > 0) {
      submissionData.append("rating", String(formData.rating));
    }

    if (imageFile) {
      submissionData.append("image", imageFile);
    }

    try {
      await api.post("/tools", submissionData, {
        withCredentials: true,
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setSubmissionSuccess(true);
      setTimeout(() => setSubmissionSuccess(false), 4000);
      setFormData(initialFormData());
      setImageFile(null);
      setImagePreview("");
    } catch (error: any) {
      console.error("Error submitting form:", error);
      alert(
        error?.response?.data?.message ||
          "Submission failed. Please try again.",
      );
    }
  };

  return (
    <div className="submit-page-container">
      <div className="submit-form-container">
        <h1 className="submit-title">Share a New AI Tool</h1>
        <p className="submit-description">
          Share an AI tool to be reviewed and added to the community.
        </p>

        {submissionSuccess && (
          <div className="submit-success-message">
            Submission successful! Pending admin approval.
          </div>
        )}

        <div className="submit-account-box">
          <h3 className="submit-section-title">Account Information</h3>

          {loadingUser ? (
            <p>Loading account information...</p>
          ) : currentUser ? (
            <>
              <p>
                <strong>Name:</strong> {currentUser.name}
              </p>
              <p>
                <strong>Email:</strong> {currentUser.email}
              </p>
              <p>
                <strong>Role:</strong> {currentUser.role || "User"}
              </p>
            </>
          ) : (
            <p>Unable to load account information.</p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="submit-form">
          <div className="submit-form-group">
            <label className="submit-label">Date Submitted</label>
            <input
              type="text"
              value={formData.dateSubmitted}
              readOnly
              className="submit-input"
            />
          </div>

          <label className="submit-checkbox-label">
            <input
              type="checkbox"
              name="contactAllowed"
              checked={formData.contactAllowed}
              onChange={handleChange}
            />
            May we contact you for more information?
          </label>

          {fields.map(({ name, label, isTextArea }) => (
            <div key={name} className="submit-form-group">
              <label className="submit-label">{label}</label>

              {isTextArea ? (
                <textarea
                  name={name}
                  value={formData[name]}
                  onChange={handleChange}
                  className="submit-textarea"
                />
              ) : (
                <input
                  type="text"
                  name={name}
                  value={formData[name]}
                  onChange={handleChange}
                  className="submit-input"
                />
              )}
            </div>
          ))}

          <div className="submit-form-group">
            <label className="submit-label">Category</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="submit-select"
            >
              <option value="">-- Select a Category --</option>
              {categoryOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="submit-form-group">
            <label className="submit-label">Primary User</label>
            <select
              name="primaryUser"
              value={formData.primaryUser}
              onChange={handleChange}
              className="submit-select"
            >
              <option value="">-- Select Primary User --</option>
              {primaryUserOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="submit-form-group">
            <label className="submit-label">Tool Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="submit-file-input"
            />
            {imagePreview && (
              <img
                src={imagePreview}
                alt="Preview"
                className="submit-image-preview"
              />
            )}
          </div>

          <div className="submit-form-group">
            <label className="submit-label">Rating</label>
            <div className="star-rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  className={`star ${formData.rating >= star ? "star-filled" : "star-empty"}`}
                  onClick={() => handleRatingClick(star)}
                  role="button"
                  aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                >
                  ★
                </span>
              ))}
              {formData.rating > 0 && (
                <span className="star-rating-text">{formData.rating} / 5</span>
              )}
            </div>
          </div>

          <button type="submit" className="submit-button">
            Submit
          </button>
        </form>

        <div className="submit-approval-note">
          <p>
            <strong>Note:</strong> When you submit a tool, it will be sent to
            the admin for review and approval. Once approved, your tool will
            appear on the Tools page for the community to explore.
          </p>
        </div>
      </div>
    </div>
  );
}
