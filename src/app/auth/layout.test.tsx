import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import AuthLayout from "./layout";

describe("AuthLayout branding", () => {
  it("uses the retained Dreamers Agent product name", () => {
    render(
      <AuthLayout>
        <p>Sign in</p>
      </AuthLayout>
    );

    expect(screen.getByText("Dreamers Agent")).toBeInTheDocument();
    expect(screen.queryByText("Immigrant Student Agent")).not.toBeInTheDocument();
  });
});
