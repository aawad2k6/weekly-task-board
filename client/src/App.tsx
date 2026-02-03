import { Route, Switch } from "wouter";
import NotFound from "@/pages/not-found";
import WeeklyTaskTracker from "@/pages/weekly-task-tracker";

function Router() {
  return (
    <Switch>
      <Route path="/" component={WeeklyTaskTracker} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return <Router />;
}
