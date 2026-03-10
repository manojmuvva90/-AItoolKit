import { useState, ChangeEvent, FormEvent } from "react";
import api from "../../api/axios";
import "./SubmitTool.css";

type FormDataType = {
  firstName: string;
  lastName: string;
  emailContact: string;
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

  dateSubmitted: string;
};

type TextFieldName = keyof Pick<
  FormDataType,
  | "title"
  | "description"
  | "toolURL"
  | "keyWords"
  | "aiToolUsed"
  | "category"
  | "primaryUser"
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
  { name: "category", label: "Category" },
  { name: "primaryUser", label: "Primary User" },
  { name: "exampleInput", label: "Example Input", isTextArea: true },
  { name: "exampleOutput", label: "Example Output", isTextArea: true },
  { name: "strengths", label: "Strengths", isTextArea: true },
  { name: "weaknesses", label: "Weaknesses", isTextArea: true },
  { name: "otherComments", label: "Other Comments", isTextArea: true },
];

export default function SubmitTool() {
  const [formData, setFormData] = useState<FormDataType>({
    firstName: "",
    lastName: "",
    emailContact: "",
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
    dateSubmitted: new Date().toISOString().split("T")[0],
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const target = e.target;
    const { name, value } = target;

    setFormData((prev) => ({
      ...prev,
      [name]:
        target instanceof HTMLInputElement && target.type === "checkbox"
          ? target.checked
          : value,
    }));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const submissionData = new FormData();

    const allFields = [
      "firstName",
      "lastName",
      "emailContact",
      "contactAllowed",
      "title",
      "description",
      "toolURL",
      "keyWords",
      "aiToolUsed",
      "category",
      "primaryUser",
      "exampleInput",
      "exampleOutput",
      "strengths",
      "weaknesses",
      "otherComments",
      "dateSubmitted",
    ] as const;

    allFields.forEach((key) => {
      submissionData.append(key, String(formData[key]));
    });

    if (imageFile) {
      submissionData.append("image", imageFile);
    }

    try {
      await api.post("/tools", submissionData);

      setSubmissionSuccess(true);
      setTimeout(() => setSubmissionSuccess(false), 4000);

      setFormData({
        firstName: "",
        lastName: "",
        emailContact: "",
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
        dateSubmitted: new Date().toISOString().split("T")[0],
      });

      setImageFile(null);
    } catch (error) {
      console.error("Error submitting form:", error);
      alert("Submission failed. Please try again.");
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

          <div className="submit-input-row">
            <div className="submit-form-group">
              <label className="submit-label">First Name</label>
              <input
                type="text"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                className="submit-input"
              />
            </div>

            <div className="submit-form-group">
              <label className="submit-label">Last Name</label>
              <input
                type="text"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                className="submit-input"
              />
            </div>
          </div>

          <div className="submit-form-group">
            <label className="submit-label">Email Contact</label>
            <input
              type="email"
              name="emailContact"
              value={formData.emailContact}
              onChange={handleChange}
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

          <div className="submit-form-group">
            <label className="submit-label">Tool Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="submit-input"
            />
          </div>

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

          <button type="submit" className="submit-button">
            Submit
          </button>
        </form>
      </div>
    </div>
  );
}
