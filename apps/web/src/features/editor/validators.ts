import { z } from "zod";

const email = z.email();
const url = z.url({ protocol: /^https?$/ });

export const isEmail = (v: string) => email.safeParse(v.trim()).success;
export const isHttpUrl = (v: string) => url.safeParse(v.trim()).success;
