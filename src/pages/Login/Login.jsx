// Import left visual panel component
import LeftPanel from "../../components/login/LeftPanel";

// Import login form component
import LoginForm from "../../components/login/LoginForm";

// Import page-specific CSS file
import "./Login.css";

// Login page component starts here
function Login() {
  // Return UI
  return (
    <main className="login-page flex min-h-screen items-center justify-center bg-[#eef6ff] p-0 sm:p-5 lg:p-8">
      {/* Main split-screen container */}
      <div className="flex min-h-screen w-full max-w-[1500px] flex-col overflow-hidden bg-white shadow-2xl shadow-slate-900/12 sm:min-h-[calc(100vh-40px)] sm:rounded-[28px] lg:min-h-[calc(100vh-64px)] lg:flex-row">
        {/* Left section starts */}
        <LeftPanel />

        {/* Right section starts */}
        <section className="flex w-full items-center justify-center bg-white px-6 py-12 sm:px-10 lg:w-[45%] lg:px-12">
          <LoginForm />
        </section>
      </div>
    </main>
  );
}

// Export component
export default Login;
