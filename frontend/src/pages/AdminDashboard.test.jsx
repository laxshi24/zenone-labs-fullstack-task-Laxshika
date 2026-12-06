import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AdminDashboard from "./AdminDashboard";

const { mockGet, mockPatch } = vi.hoisted(() => ({
  mockGet: vi.fn(),
  mockPatch: vi.fn(),
}));

vi.mock("../api/client", () => ({
  default: {
    get: mockGet,
    patch: mockPatch,
  },
  getErrorMessage: (error) => error.message,
}));

vi.mock("../components/Navbar", () => ({
  default: () => null,
}));

vi.mock("../components/TaskForm", () => ({
  default: () => null,
}));

describe("AdminDashboard", () => {
  let task;

  beforeEach(() => {
    vi.clearAllMocks();
    task = {
      id: 12,
      title: "Quarterly release",
      description: "Prepare the release plan",
      status: "ToDo",
      reviewStatus: "Pending",
      reviewNote: null,
      dueDate: null,
      createdAt: "2026-01-01T00:00:00Z",
      ownerName: "Alex",
    };

    mockGet.mockImplementation(async (url) => {
      if (url === "/admin/dashboard") {
        return {
          data: {
            totalUsers: 1,
            totalTasks: 1,
            pendingTasks: 1,
            approvedTasks: 0,
            rejectedTasks: 0,
          },
        };
      }

      return {
        data: {
          items: [task],
          totalCount: 1,
          page: 1,
          pageSize: 8,
        },
      };
    });
    mockPatch.mockResolvedValue({ data: {} });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends an approve action for a pending task", async () => {
    const user = userEvent.setup();
    render(<AdminDashboard />);

    await screen.findByText("Quarterly release");
    await user.click(screen.getByRole("button", { name: "Approve" }));

    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith(
        "/admin/tasks/12/review",
        {
          reviewStatus: "Approved",
          reviewNote: "",
        }
      );
    });
  });

  it("sends a rejection reason", async () => {
    const user = userEvent.setup();
    vi.spyOn(window, "prompt").mockReturnValue("Add a delivery date.");
    render(<AdminDashboard />);

    await screen.findByText("Quarterly release");
    await user.click(screen.getByRole("button", { name: "Reject" }));

    await waitFor(() => {
      expect(mockPatch).toHaveBeenCalledWith(
        "/admin/tasks/12/review",
        {
          reviewStatus: "Rejected",
          reviewNote: "Add a delivery date.",
        }
      );
    });
  });

  it("does not show approval buttons for an approved task", async () => {
    task.reviewStatus = "Approved";
    render(<AdminDashboard />);

    await screen.findByText("Quarterly release");
    expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reject" })).not.toBeInTheDocument();
  });
});
