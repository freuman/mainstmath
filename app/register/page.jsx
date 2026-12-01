import RegisterForm from "./RegisterForm";

export const metadata = { title: "Register | Main Street Math" };

export default function RegisterPage() {
  return (
    <main className="regpage">
      <div className="formwrap">
        <h1>Register</h1>
        <p className="lede">One form covers all your children. You'll pay by card on the next page, and you'll get a receipt by email.</p>
        <RegisterForm />
      </div>
    </main>
  );
}
