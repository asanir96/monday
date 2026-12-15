import { StatusPicker } from './StatusPicker'
import { PriorityPicker } from './PriorityPicker'
import { LabelPicker } from './LabelPicker'
import { DatePicker } from './DatePicker'
import { TaskText } from './TaskText'
import { TaskFile } from './TaskFile'
import { NumberPicker } from './NumberPicker'
import { TaskMembers } from './TaskMembers'
import {TimelinePicker} from './TimelinePicker'
import { PeoplePicker } from './PeoplePicker'
// A task's value for one column, with the column type's picker - a table cell (TaskPreview) or a row of TaskModal
export function DynamicColumn(props) {
    const cmpMap = {
        'status': <StatusPicker {...props} />,
        'priority': <PriorityPicker {...props} />,
        'labels': <LabelPicker {...props} />,
        'date': <DatePicker {...props} />,
        'text': <TaskText {...props} />,
        'files': <TaskFile {...props} />,
        'number': <NumberPicker {...props} />,
        'members': <TaskMembers {...props} />,
        'timeline':<TimelinePicker {...props}/>,
        'people':<PeoplePicker {...props}/>

    }
    return cmpMap[props.cmpType]
}
