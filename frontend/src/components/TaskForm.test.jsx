import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TaskForm from "./TaskForm";

const { mockPost, mockPut } = vi.hoisted(() => ({
  mockPost: vi.fn(),
  mockPut: vi.fn(),
}));

vi.mock("../api/client", () => ({
  default: {
    post: mockPost,
    put: mockPut,
  },
  getErrorMessage: (error) => error.message,
}));

describe("TaskForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPost.mockResolvedValue({ data: {} });
    mockPut.mockResolvedValue({ data: {} });
  });

  it("does not submit when title is empty", async () => {
    const user = userEvent.setup();
    render(<TaskForm onClose={vi.fn()} onSaved={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(screen.getByText("Title is required.")).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();
  });

  it("does not submit when title exceeds 200 characters", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <TaskForm onClose={vi.fn()} onSaved={vi.fn()} />
    );

    fireEvent.change(container.querySelector('input[name="title"]'), {
      target: { value: "T".repeat(201) },
    });
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(screen.getByText("Max 200 characters.")).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();
  });

  it("posts a valid new task to the task endpoint", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const { container } = render(
      <TaskForm onClose={vi.fn()} onSaved={onSaved} />
    );

    await user.type(
      container.querySelector('input[name="title"]'),
      "Release plan"
    );
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(mockPost).toHaveBeenCalledWith("/tasks", {
        title: "Release plan",
        description: null,
        status: "ToDo",
        dueDate: null,
      });
    });
    expect(onSaved).toHaveBeenCalledWith(true);
  });

  it("puts an admin edit to the admin task endpoint", async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const { container } = render(
      <TaskForm
        admin
        task={{
          id: 12,
          title: "Old title",
          description: "",
          status: "ToDo",
          dueDate: "",
          reviewStatus: "Pending",
        }}
        onClose={vi.fn()}
        onSaved={onSaved}
      />
    );

    const title = container.querySelector('input[name="title"]');
    await user.clear(title);
    await user.type(title, "Updated title");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(mockPut).toHaveBeenCalledWith("/admin/tasks/12", {
        title: "Updated title",
        description: null,
        status: "ToDo",
        dueDate: null,
      });
    });
    expect(onSaved).toHaveBeenCalledWith(false);
  });

  it("shows a server error after a failed submit", async () => {
    const user = userEvent.setup();
    mockPost.mockRejectedValue(new Error("Server rejected the task"));
    const { container } = render(
      <TaskForm onClose={vi.fn()} onSaved={vi.fn()} />
    );

    await user.type(
      container.querySelector('input[name="title"]'),
      "Release plan"
    );
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(
      await screen.findByText("Server rejected the task")
    ).toBeInTheDocument();
  });
});
