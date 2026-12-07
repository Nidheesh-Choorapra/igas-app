import { z } from "zod";

const timeSchema = z.string().regex(/^\d{2}:\d{2}$/, "Enter a time.");
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date.");
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Choose a client from the list.");

export const serviceLineSchema = z
  .object({
    makeup: z.boolean(),
    hair: z.boolean(),
    saree: z.boolean(),
    count: z.number().int().min(1, "Each line needs at least one person."),
  })
  .refine((line) => line.makeup || line.hair || line.saree, { message: "Pick at least one service on every line." });

export const clientInputSchema = z.object({
  name: z.string().trim().min(1, "Enter the client's name.").max(120),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  instagram: z.string().trim().max(80).optional().or(z.literal("")),
  email: z.union([z.string().trim().email("That email doesn't look right."), z.literal("")]).optional(),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

const paymentDraftSchema = z.object({
  amount: z.number().int().min(0),
  mode: z.enum(["upi", "cash", "bank"]),
  paidOn: dateSchema,
  reference: z.string().trim().max(200).optional().or(z.literal("")),
});

export const workDaySchema = z.object({
  eventDate: dateSchema,
  readyBy: timeSchema,
  location: z.string().trim().min(1, "Enter the location.").max(200),
  mapUrl: z.string().trim().max(500).optional().or(z.literal("")),
  serviceLines: z.array(serviceLineSchema).min(1, "Add at least one service line."),
});

export const bookingCreateSchema = z
  .object({
    status: z.enum(["lead", "advance", "confirmed"]),
    clientId: z.union([objectId, z.literal("")]).optional(),
    client: clientInputSchema.optional(),
    category: z.enum(["bridal", "groom", "guest", "model_shoot"]),
    days: z.array(workDaySchema).min(1, "Add at least one day.").max(8, "A booking can cover up to 8 days."),
    totalAmount: z.number().int().min(0, "Enter the total in rupees."),
    advance: paymentDraftSchema.optional(),
    notes: z.string().trim().max(5000).optional().or(z.literal("")),
    createAgreement: z.boolean().optional(),
  })
  .superRefine((value, ctx) => {
    if (!value.clientId && !value.client?.name) {
      ctx.addIssue({ code: "custom", message: "Choose a client or enter a new name.", path: ["client"] });
    }
    if (value.status === "advance" && !(value.advance && value.advance.amount > 0)) {
      ctx.addIssue({
        code: "custom",
        message: "Enter the advance received to mark this as advance paid.",
        path: ["advance"],
      });
    }
  });

export const bookingUpdateSchema = z.object({
  clientId: objectId.optional(),
  client: clientInputSchema.optional(),
  category: z.enum(["bridal", "groom", "guest", "model_shoot"]).optional(),
  days: z.array(workDaySchema).min(1).max(8).optional(),
  totalAmount: z.number().int().min(0).optional(),
  notes: z.string().trim().max(5000).optional().or(z.literal("")),
  createAgreement: z.boolean().optional(),
});

export const statusChangeSchema = z
  .object({
    status: z.enum(["lead", "advance", "confirmed", "completed", "cancelled"]),
    reason: z.string().trim().max(500).optional().or(z.literal("")),
  })
  .superRefine((value, ctx) => {
    if (value.status === "cancelled" && !value.reason?.trim()) {
      ctx.addIssue({ code: "custom", message: "A reason is needed to cancel.", path: ["reason"] });
    }
  });

export const paymentSchema = z.object({
  kind: z.enum(["advance", "balance", "other"]),
  amount: z.number().int().positive("Enter an amount in rupees."),
  mode: z.enum(["upi", "cash", "bank"]),
  paidOn: dateSchema,
  reference: z.string().trim().max(200).optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter the studio email."),
  password: z.string().min(1, "Enter the password."),
  remember: z.boolean().optional(),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Enter the current password."),
  newPassword: z.string().min(8, "Use at least 8 characters."),
});

export const forgotSchema = z.object({
  email: z.string().trim().email("Enter the studio email."),
});

export const resetSchema = z.object({
  token: z.string().min(20),
  password: z.string().min(8, "Use at least 8 characters."),
});

export const settingsSchema = z
  .object({
    studioName: z.string().trim().min(1, "Enter the studio name.").max(80).optional(),
    studioAddress: z.string().trim().max(300).optional(),
    agreementClauses: z.array(z.string().trim().min(1, "A term can't be empty.").max(800)).max(20).optional(),
    reminders: z
      .object({
        dayBeforeAt: timeSchema,
        morningOfAt: timeSchema,
        leadAfterDays: z.union([z.literal(2), z.literal(3), z.literal(5), z.literal(7)]),
        balanceDue: z.boolean(),
      })
      .optional(),
    theme: z.enum(["dark", "light", "system"]).optional(),
    socialLinks: z
      .object({
        instagram: z.string().trim().max(80).optional().or(z.literal("")),
        email: z.union([z.string().trim().email("That email doesn't look right."), z.literal("")]).optional(),
      })
      .optional(),
  })
  .refine((value) => Object.values(value).some((item) => item !== undefined), { message: "Nothing to save." });

export const signSchema = z.object({
  name: z.string().trim().min(3, "Type your full name.").max(120),
  signature: z
    .string()
    .min(8, "Draw your signature.")
    .max(50000)
    .regex(/^[MLHVCSQTAZmlhvcsqtaz0-9\s,.\-]+$/, "Draw the signature again."),
  agreed: z.literal(true, { errorMap: () => ({ message: "Tick the box to agree." }) }),
});

export const pushSubscribeSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
  deviceLabel: z.string().max(120).optional(),
});

export const pushUnsubscribeSchema = z.object({
  endpoint: z.string().url(),
});

export const readNotificationsSchema = z.union([
  z.object({ all: z.literal(true) }),
  z.object({ id: objectId }),
]);

export type BookingCreateInput = z.infer<typeof bookingCreateSchema>;
export type BookingUpdateInput = z.infer<typeof bookingUpdateSchema>;
export type ClientInput = z.infer<typeof clientInputSchema>;
export type SettingsInput = z.infer<typeof settingsSchema>;
