import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Tasks from "./Tasks";

const { mockGet } = vi.hoisted(() => ({
  mockGet: vi.fn(),
}));

vi.mock("../api/client", () => ({
  default: {
    get: mockGet,
    put: vi.fn(),
    delete: vi.fn(),
    post: vi.fn(),
  },
  getErrorMessage: (error) => error.message,
}));

vi.mock("../components/Navbar", () => ({
  default: () => null,
}));

vi.mock("../components/TaskForm", () => ({
  default: () => null,
}));

describe("Tasks page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockResolvedValue({
      data: {
        items: [{
          id: 1,
          title: "Inbox item",
          description: null,
          status: "ToDo",
          reviewStatus: "Pending",
          reviewNote: null,
          dueDate: null,
          createdAt: "2026-01-01T00:00:00Z",
          ownerName: "User",
        }],
        totalCount: 9,
        page: 1,
        pageSize: 8,
      },
    });
  });

  it("requests page two when Next is clicked", async () => {
    const user = userEvent.setup();
    render(<Tasks />);

    await screen.findByText("Inbox item");
    await user.click(screen.getByRole("button", { name: "Next" }));

    await waitFor(() => {
      expect(mockGet).toHaveBeenLastCalledWith(
        "/tasks",
        expect.objectContaining({
          params: expect.objectContaining({
            page: 2,
            pageSize: 8,
          }),
        })
      );
    });
  });
});
