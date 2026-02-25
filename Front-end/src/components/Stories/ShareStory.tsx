import { useState } from "react";
import "./Stories.css"; 

export default function ShareStory() {
  const [form, setForm] = useState({
    name: "",
    title: "",
    content: "",
  });

  const [submitted, setSubmitted] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Story submitted:", form);
    setSubmitted(true);
    // Later: send form data to backend
  };

  return (
    <section className="stories-container">
      <h2 className="stories-title">Share Your Story</h2>

      {!submitted ? (
        <form className="share-form" onSubmit={handleSubmit}>
          <input
            type="text"
            name="name"
            placeholder="Your Name"
            value={form.name}
            onChange={handleChange}
            required
          />
          <input
            type="text"
            name="title"
            placeholder="Story Title"
            value={form.title}
            onChange={handleChange}
            required
          />
          <textarea
            name="content"
            placeholder="Your experience..."
            rows={6}
            value={form.content}
            onChange={handleChange}
            required
          ></textarea>
          <button type="submit">Submit Story</button>
        </form>
      ) : (
        <p className="thank-you-message">Thank you for sharing your story!</p>
      )}
    </section>
  );
}
