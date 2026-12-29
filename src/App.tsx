import { Route, Switch, Redirect } from "wouter";
import { Toaster } from "sonner";
import { toastOptions } from "@rymel/ui";
import { LoginPage } from "@pages/LoginPage";
import { DashboardPage } from "@pages/DashboardPage";
import { UsersPage } from "@pages/UsersPage";
import { BomListPage } from "@pages/BomListPage";
import { DesignListPage } from "@pages/DesignListPage";
import { DesignDetailPage } from "@pages/DesignDetailPage";
import { BomEditorPage } from "@pages/BomEditorPage";
import { DesignCodeRulesPage } from "@pages/DesignCodeRulesPage";
import { FormulasPage } from "@pages/FormulasPage";
import { TemplateListPage } from "@pages/TemplateListPage";
import { TemplateEditorPage } from "@pages/TemplateEditorPage";
import { PhantomItemListPage } from "@pages/PhantomItemListPage";
import { PhantomItemEditorPage } from "@pages/PhantomItemEditorPage";
import { SemiFinishedListPage } from "@pages/SemiFinishedListPage";
import { TypeListPage } from "@pages/TypeListPage";
import { TypeDetailPage } from "@pages/TypeDetailPage";
import { ElementFormatPage } from "@pages/ElementFormatPage";
import { SiesaCriteriaPage } from "@pages/SiesaCriteriaPage";
import { SiesaTechnicalFieldsPage } from "@pages/SiesaTechnicalFieldsPage";
import { SiesaFixedValuesPage } from "@pages/SiesaFixedValuesPage";
import { FieldSetListPage } from "@pages/FieldSetListPage";
import { FieldSetEditorPage } from "@pages/FieldSetEditorPage";
import { SubTypeAccessoriesPage } from "@pages/SubTypeAccessoriesPage";
import { ProtectedRoute } from "@components/ProtectedRoute";
import { useAuthStore } from "@store/authStore";
import { Role } from "@/types/user.types";

const App = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <>
      <Switch>
        <Route path="/login">
          {isAuthenticated ? <Redirect to="/dashboard" /> : <LoginPage />}
        </Route>

        <Route path="/dashboard">
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        </Route>

        <Route path="/users">
          <ProtectedRoute>
            <UsersPage />
          </ProtectedRoute>
        </Route>

        <Route path="/bom">
          <ProtectedRoute>
            <BomListPage />
          </ProtectedRoute>
        </Route>

        <Route path="/bom/:id">
          <ProtectedRoute>
            <BomEditorPage />
          </ProtectedRoute>
        </Route>

        <Route path="/design-code-rules">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <DesignCodeRulesPage />
          </ProtectedRoute>
        </Route>

        <Route path="/formulas">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <FormulasPage />
          </ProtectedRoute>
        </Route>

        <Route path="/designs">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <DesignListPage />
          </ProtectedRoute>
        </Route>

        <Route path="/designs/:id">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <DesignDetailPage />
          </ProtectedRoute>
        </Route>

        <Route path="/templates">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <TemplateListPage />
          </ProtectedRoute>
        </Route>

        <Route path="/templates/:id">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <TemplateEditorPage />
          </ProtectedRoute>
        </Route>

        <Route path="/semi-finished">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <SemiFinishedListPage />
          </ProtectedRoute>
        </Route>

        <Route path="/types">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <TypeListPage />
          </ProtectedRoute>
        </Route>

        <Route path="/types/:id">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <TypeDetailPage />
          </ProtectedRoute>
        </Route>

        <Route path="/types/:id/sap-reference">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <ElementFormatPage kind="SAP_REFERENCE" />
          </ProtectedRoute>
        </Route>

        <Route path="/types/:id/description">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <ElementFormatPage kind="DESCRIPTION" />
          </ProtectedRoute>
        </Route>

        <Route path="/types/:id/siesa-fixed-values">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <SiesaFixedValuesPage />
          </ProtectedRoute>
        </Route>

        <Route path="/types/:id/siesa-criteria">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <SiesaCriteriaPage />
          </ProtectedRoute>
        </Route>

        <Route path="/types/:id/siesa-technical-fields">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <SiesaTechnicalFieldsPage />
          </ProtectedRoute>
        </Route>

        <Route path="/types/:typeId/subtypes/:id/accessories">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <SubTypeAccessoriesPage />
          </ProtectedRoute>
        </Route>

        <Route path="/fields">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <FieldSetListPage />
          </ProtectedRoute>
        </Route>

        <Route path="/fields/:id">
          <ProtectedRoute roles={[Role.ADMIN]}>
            <FieldSetEditorPage />
          </ProtectedRoute>
        </Route>

        <Route path="/phantom-items">
          <ProtectedRoute roles={[Role.ADMIN, Role.DESIGN, Role.NORM]}>
            <PhantomItemListPage />
          </ProtectedRoute>
        </Route>

        <Route path="/phantom-items/:id">
          <ProtectedRoute roles={[Role.ADMIN, Role.DESIGN, Role.NORM]}>
            <PhantomItemEditorPage />
          </ProtectedRoute>
        </Route>

        <Route path="/">
          <Redirect to={isAuthenticated ? "/dashboard" : "/login"} />
        </Route>

        <Route>
          <Redirect to="/" />
        </Route>
      </Switch>

      <Toaster position="top-right" toastOptions={toastOptions} />
    </>
  );
};

export default App;
