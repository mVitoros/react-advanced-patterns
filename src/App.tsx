import { useEffect, useState } from "react";
import Cache from "./caching/cache";

const fetchUsers = async () => {
  const response = await fetch("https://jsonplaceholder.typicode.com/users");

  if (!response.ok) {
    throw new Error("Something went wrong");
  }

  const users: { id: number; name: string }[] = await response.json();

  return users;
};

const cache = new Cache();

function App() {
  const [rUsers, setRUsers] = useState<{ id: number; name: string }[]>([]);
  console.log(cache.entries());
  useEffect(() => {
    const loadUsers = async () => {
      const users = await cache.fetch(fetchUsers, "users");
      setRUsers(users);
    };
    const loadUsers1 = async () => {
      const users = await cache.fetch(fetchUsers, "users");
      setRUsers(users);
    };
    loadUsers();
    loadUsers1();
  }, []);

  console.log(rUsers);

  return (
    <div>
      <button
        onClick={() => {
          console.log("=== Attempting to call backend ===");
          cache.fetch(fetchUsers, "users").then((users) => setRUsers(users));
        }}
      >
        Fetch
      </button>
      <button
        onClick={() => {
          cache.invalidate("users");
        }}
      >
        Invalidate
      </button>
    </div>
  );
}

export default App;
