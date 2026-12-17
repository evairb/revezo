
import { createBrowserRouter } from "react-router-dom";

import { DashboardPage } from "../../feature/dashboard/pages/DashboardPage";
import { ChurchesPage } from "../../feature/churches/church/page/ChurchesPage";
import { MinistriesPage } from "../../feature/ministries/pages/MinistriesPage";
import { ServicesPage } from "../../feature/services/pages/ServicesPage";
import { SchedulesPage } from "../../feature/schedules/pages/SchedulesPage";
import { OccurrenceDetailsPage } from "../../feature/schedules/pages/OccurrenceDetailsPage";

import { MainLayout } from "../layouts/MainLayout";
import { LoginPage } from "../../feature/auth/pages/LoginPage";
import { GuestRoute } from "./GuestRoute";
import { ProtectedRoute } from "./ProtectedRoute";

import { ChurchMembersPage } from "../../feature/churches/members/page/ChurchMembersPage";
import { RegisterPage } from "../../feature/auth/pages/RegisterPage";
import { ChurchMemberDetailsPage } from "../../feature/churches/members/page/ChurchMemberDetailsPage";

import { MinistryMembersPage } from "../../feature/ministries/pages/MinistryMembersPage";
import { MinistryFunctionsPage } from "../../feature/ministries/pages/MinistryFunctionsPage";

import { MyAvailabilityPage } from "../../feature/availability/pages/MyAvailabilityPage";

import { TeamAvailabilityPage } from "../../feature/availability/pages/TeamAvailabilityPage";

export const router = createBrowserRouter([
  // Rotas públicas
  {
    element: <GuestRoute />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/cadastro", element: <RegisterPage /> },
    ],
  },

  // Rotas protegidas
  {
    path: "/",
    element: <ProtectedRoute />,
    children: [
      {
        path: "/",
        element: <MainLayout />,
        children: [
          { index: true, element: <DashboardPage /> },

          { path: "igrejas", element: <ChurchesPage /> },
          {
            path: "igrejas/:churchId/membros",
            element: <ChurchMembersPage />,
          },
          {
            path: "igrejas/:churchId/membros/:memberId",
            element: <ChurchMemberDetailsPage />,
          },

          { path: "ministerios", element: <MinistriesPage /> },
          {
            path: "ministerios/:ministryId/membros",
            element: <MinistryMembersPage />,
          },
          {
            path: "ministerios/:ministryId/funcoes",
            element: <MinistryFunctionsPage />,
          },

          { path: "cultos", element: <ServicesPage /> },

          { path: "escalas", element: <SchedulesPage /> },
          {
            path: "escalas/:occurrenceId",
            element: <OccurrenceDetailsPage />,
          },
          { path: "disponibilidade", element: <MyAvailabilityPage /> },

          {
            path: "disponibilidade/equipe",
            element: <TeamAvailabilityPage />,
          },
        ],
      },
    ],
  },
]);
