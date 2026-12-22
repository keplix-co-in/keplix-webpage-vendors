import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";

// a busy computer made findBy… give up after one second and fail a different test each run
configure({ asyncUtilTimeout: 5000 });
