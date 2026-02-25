import { useState, ChangeEvent, FormEvent } from "react";
import "./Contact.css";

type ContactFormData = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

function Contact() {
  const [formData, setFormData] = useState<ContactFormData>({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const [submitted, setSubmitted] = useState(false);


  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

const handleSubmit = (e: FormEvent) => {
  e.preventDefault();
  console.log("Form submitted:", formData);
  setSubmitted(true);
  setTimeout(() => setSubmitted(false), 4000);
  setFormData({ name: "", email: "", subject: "", message: "" });
};


  return (
    <div className="contact-container">
      <h1 className="contact-title">Contact Us</h1>
      <p className="contact-description">
        Have a question or feedback? Let us know.
      </p>{submitted && (
  <div className="contact-success-message">
   Message sent successfully! We'll get back to you soon.
  </div>
)}

      <form onSubmit={handleSubmit} className="contact-form">
        <div className="contact-form-group">
          <label className="contact-label">Name</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            className="contact-input"
          />
        </div>
        <div className="contact-form-group">
          <label className="contact-label">Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
            className="contact-input"
          />
        </div>
        <div className="contact-form-group">
          <label className="contact-label">Subject</label>
          <input
            type="text"
            name="subject"
            value={formData.subject}
            onChange={handleChange}
            required
            className="contact-input"
          />
        </div>
        <div className="contact-form-group">
          <label className="contact-label">Message</label>
          <textarea
            name="message"
            value={formData.message}
            onChange={handleChange}
            required
            className="contact-textarea"
          />
        </div>
        <button type="submit" className="contact-button">
          Send Message
        </button>
      </form>
    </div>
  );
}

export default Contact;
