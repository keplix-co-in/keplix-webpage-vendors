import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";

// a busy computer made findBy… give up after one second and fail a different test each run
configure({ asyncUtilTimeout: 5000 });

// Next swaps these for real fonts when it builds; there is no build in a test
const font = () => ({ className: "", variable: "", style: {} });
vi.mock("next/font/google", () => ({ Anek_Latin: font, Mukta: font }));
