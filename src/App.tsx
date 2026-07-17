import { useQuery } from "./caching/useQuery";

type Users = {
  results: {
    name: { first: string; last: string };
    phone: string;
    email: string;
  }[];
};

let fetchCallCount = 0;

const fetchUsers = async (): Promise<Users> => {
  fetchCallCount++; // Increment on every call

  const response = await fetch("https://randomuser.me/api/");

  if (!response.ok) {
    throw new Error("Something went wrong");
  }

  const users: Users = await response.json();

  // Trigger the 2-second inline delay ONLY on the second call
  if (fetchCallCount === 2) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  return users;
};

function App() {
  const { data, refetch, invalidate, status } = useQuery({
    fetcherFn: fetchUsers,
    key: "users",
  });

  console.log(data);
  console.log(status);

  return (
    <div>
      <button
        onClick={() => {
          console.log("=== Attempting to call backend ===");
          refetch();
        }}
      >
        Fetch
      </button>
      <button
        onClick={() => {
          invalidate("users");
        }}
      >
        Invalidate
      </button>

      <div>
        {data?.results.map((user, id) => (
          <div key={id}>
            <div>
              {user.name.first}
              {user.name.last}
            </div>
            <div>{user.email}</div>
            <div>{user.phone}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
