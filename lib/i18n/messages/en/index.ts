import type { Messages } from "../../types";
import { common } from "./common";
import { auth } from "./auth";
import { nav } from "./nav";
import { shell } from "./shell";
import { roles } from "./roles";
import { accounts } from "./accounts";
import { participants } from "./participants";
import { lots } from "./lots";
import { validation } from "./validation";
import { apiErrors, apiDetails } from "./api-errors";
import { enums } from "./enums";

export const en: Messages = { common, auth, nav, shell, roles, accounts, participants, lots, validation, apiErrors, apiDetails, enums };
