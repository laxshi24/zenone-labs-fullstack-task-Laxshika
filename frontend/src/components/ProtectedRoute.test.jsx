import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";

vi.mock("../context/useAuth", () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from "../context/useAuth";

function renderAdminRoute() {
  return render(
    <MemoryRouter initialEntries={["/admin"]}>
      <Routes>
        <Route
          path="/admin"
          element={
            <ProtectedRoute role="Admin">
              <p>Admin dashboard</p>
            </ProtectedRoute>
          }
        />
        <Route path="/tasks" element={<p>User tasks</p>} />
        <Route path="/login" element={<p>Login page</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("ProtectedRoute", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects a user away from the admin route", () => {
    useAuth.mockReturnValue({ user: { role: "User" } });
    renderAdminRoute();
    expect(screen.getByText("User tasks")).toBeInTheDocument();
  });

  it("renders the admin route for an admin", () => {
    useAuth.mockReturnValue({ user: { role: "Admin" } });
    renderAdminRoute();
    expect(screen.getByText("Admin dashboard")).toBeInTheDocument();
  });

  it("redirects a signed-out visitor to login", () => {
    useAuth.mockReturnValue({ user: null });
    renderAdminRoute();
    expect(screen.getByText("Login page")).toBeInTheDocument();
  });
});
